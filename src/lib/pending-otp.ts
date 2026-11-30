// Nhớ email đang chờ nhập OTP bằng cookie httpOnly ngắn hạn (không đưa email lên URL).
import { cookies } from "next/headers";
import { z } from "zod";
import type { OtpPurpose } from "@/generated/prisma/client";
import { nameSchema } from "./auth-input";

const COOKIE = "mlc_otp";

/**
 * Tên + mật khẩu (đã băm bcrypt) người đăng ký vừa nhập. Chỉ được ghi vào tài khoản khi chính
 * trình duyệt này nhập đúng mã OTP gửi về email, nên người khác đăng ký trùng email (chưa xác minh)
 * không thể gài mật khẩu của họ vào tài khoản của chủ email.
 */
const Registration = z.object({ name: nameSchema, hash: z.string().regex(/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/) });
export type PendingRegistration = z.infer<typeof Registration>;

const Pending = z.object({
  email: z.email(),
  purpose: z.enum(["VERIFY", "RESET"]),
  next: z.string().max(500),
  reg: Registration.optional(),
});
export type PendingOtp = z.infer<typeof Pending>;

export async function setPendingOtp(email: string, purpose: OtpPurpose, next = "/", reg?: PendingRegistration) {
  (await cookies()).set(COOKIE, JSON.stringify({ email, purpose, next, reg }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 60,
  });
}

export async function getPendingOtp(purpose: OtpPurpose): Promise<PendingOtp | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = Pending.safeParse(JSON.parse(raw));
    return parsed.success && parsed.data.purpose === purpose ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function clearPendingOtp() {
  (await cookies()).delete(COOKIE);
}

/** "lan@example.com" -> "l**@example.com" để hiện trên trang nhập mã */
export function maskEmail(email: string) {
  const [user, domain] = email.split("@");
  if (!domain) return email;
  const shown = user.length <= 2 ? user[0] : user.slice(0, 2);
  return `${shown}${"*".repeat(Math.max(2, user.length - shown.length))}@${domain}`;
}
