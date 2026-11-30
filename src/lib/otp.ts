// Mã OTP 6 số gửi qua email để xác minh tài khoản / đặt lại mật khẩu.
import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { prisma } from "./prisma";
import { sendMail, otpMail } from "./mail";
import { countAttempts, recordAttempt } from "./rate-limit";
import type { OtpPurpose } from "@/generated/prisma/client";

export const OTP_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_SECONDS = 60;
const PER_EMAIL_PER_HOUR = 5;
const PER_IP_PER_HOUR = 20;

function hashCode(email: string, purpose: OtpPurpose, code: string) {
  return createHash("sha256")
    .update(`${purpose}:${email}:${code}:${process.env.SESSION_SECRET ?? ""}`)
    .digest("hex");
}

/** Số giây còn phải chờ trước khi được gửi mã mới (0 = gửi được ngay). */
export async function otpCooldown(email: string, purpose: OtpPurpose) {
  const last = await prisma.emailOtp.findFirst({
    where: { email, purpose },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  if (!last) return 0;
  const wait = OTP_RESEND_SECONDS - Math.floor((Date.now() - last.createdAt.getTime()) / 1000);
  return Math.max(0, wait);
}

export type IssueResult = { ok: true } | { ok: false; error: string; retryAfter?: number };

/** Tạo mã mới (mã cũ cùng mục đích hết hiệu lực) và gửi email. */
export async function issueOtp(email: string, purpose: OtpPurpose, ip: string): Promise<IssueResult> {
  const wait = await otpCooldown(email, purpose);
  if (wait > 0) return { ok: false, error: `Vui lòng chờ ${wait} giây rồi gửi lại mã.`, retryAfter: wait };

  const hourAgo = new Date(Date.now() - 3_600_000);
  const [byEmail, byIp] = await Promise.all([
    prisma.emailOtp.count({ where: { email, createdAt: { gte: hourAgo } } }),
    countAttempts("otp", ip, 60),
  ]);
  if (byEmail >= PER_EMAIL_PER_HOUR || byIp >= PER_IP_PER_HOUR) {
    return { ok: false, error: "Bạn đã yêu cầu quá nhiều mã. Vui lòng thử lại sau 1 giờ." };
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const now = new Date();
  const [, otp] = await prisma.$transaction([
    prisma.emailOtp.updateMany({ where: { email, purpose, usedAt: null }, data: { usedAt: now } }),
    prisma.emailOtp.create({
      data: {
        email,
        purpose,
        codeHash: hashCode(email, purpose, code),
        expiresAt: new Date(now.getTime() + OTP_MINUTES * 60_000),
      },
    }),
  ]);
  await recordAttempt("otp", ip);

  try {
    await sendMail(otpMail(email, code, purpose, OTP_MINUTES));
  } catch {
    // gửi không được thì xóa mã để người dùng gửi lại ngay, không phải chờ
    await prisma.emailOtp.delete({ where: { id: otp.id } }).catch(() => {});
    return { ok: false, error: "Không gửi được email. Vui lòng thử lại sau ít phút." };
  }
  // dọn mã cũ hơn 1 ngày
  await prisma.emailOtp.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 86_400_000) } } });
  return { ok: true };
}

export type CheckResult = { ok: true } | { ok: false; error: string };

/** Kiểm tra mã. Đúng thì mã bị dùng luôn (không dùng lại được). */
export async function checkOtp(email: string, purpose: OtpPurpose, code: string): Promise<CheckResult> {
  if (!/^\d{6}$/.test(code)) return { ok: false, error: "Mã gồm 6 chữ số." };

  const otp = await prisma.emailOtp.findFirst({
    where: { email, purpose, usedAt: null },
    orderBy: { createdAt: "desc" },
  });
  if (!otp || otp.expiresAt < new Date()) {
    return { ok: false, error: "Mã đã hết hạn hoặc không tồn tại. Bấm “Gửi lại mã” để nhận mã mới." };
  }
  if (otp.attempts >= OTP_MAX_ATTEMPTS) {
    return { ok: false, error: "Nhập sai quá nhiều lần. Bấm “Gửi lại mã” để nhận mã mới." };
  }

  const expected = Buffer.from(otp.codeHash, "hex");
  const actual = Buffer.from(hashCode(email, purpose, code), "hex");
  if (!timingSafeEqual(expected, actual)) {
    const { attempts } = await prisma.emailOtp.update({
      where: { id: otp.id },
      data: { attempts: { increment: 1 } },
      select: { attempts: true },
    });
    const left = OTP_MAX_ATTEMPTS - attempts;
    return {
      ok: false,
      error: left > 0 ? `Mã không đúng. Bạn còn ${left} lần thử.` : "Nhập sai quá nhiều lần. Bấm “Gửi lại mã” để nhận mã mới.",
    };
  }

  // Đánh dấu đã dùng; nếu hai yêu cầu cùng lúc thì chỉ một yêu cầu thắng
  const { count } = await prisma.emailOtp.updateMany({ where: { id: otp.id, usedAt: null }, data: { usedAt: new Date() } });
  if (count === 0) return { ok: false, error: "Mã đã được dùng. Bấm “Gửi lại mã” để nhận mã mới." };
  return { ok: true };
}
