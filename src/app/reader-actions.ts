"use server";

// Đăng ký, đăng nhập, xác minh email, quên mật khẩu, tài khoản của độc giả.
// Phiên đăng nhập là JWT trong cookie httpOnly (xem src/lib/session.ts, reader-auth.ts).
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { clientIp, hashIp } from "@/lib/client-ip";
import { clearAttempts, countAttempts, recordAttempt } from "@/lib/rate-limit";
import { checkOtp, issueOtp } from "@/lib/otp";
import { emailSchema, nameSchema, otpSchema, passwordSchema, safeNext } from "@/lib/auth-input";
import { clearPendingOtp, getPendingOtp, setPendingOtp } from "@/lib/pending-otp";
import { endReaderSession, getCurrentUser, startReaderSession } from "@/lib/reader-auth";

export type AuthState = { error?: string; ok?: string; retryAfter?: number } | undefined;

const MAX_LOGIN_FAILS = 5;
const LOGIN_WINDOW_MIN = 15;
/** Sai mật khẩu của cùng một email (từ mọi IP) quá số này thì khóa đăng nhập email đó tạm thời */
const MAX_EMAIL_FAILS = 10;
const BCRYPT_ROUNDS = 10;

// So mật khẩu với một hash giả khi email không tồn tại, để thời gian trả lời như nhau
// (không đoán được email nào đã đăng ký qua tốc độ phản hồi).
let dummyHash: Promise<string> | null = null;
function getDummyHash() {
  dummyHash ??= bcrypt.hash("mlc-dummy-password", BCRYPT_ROUNDS);
  return dummyHash;
}

function firstError(e: z.ZodError) {
  return e.issues[0]?.message ?? "Dữ liệu không hợp lệ";
}

function field(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
}

// ───────────────────────── Đăng ký ─────────────────────────

const RegisterSchema = z
  .object({ email: emailSchema, name: nameSchema, password: passwordSchema, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { message: "Mật khẩu nhập lại không khớp", path: ["confirm"] });

export async function register(_: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = RegisterSchema.safeParse({
    email: field(fd, "email"),
    name: field(fd, "name"),
    password: field(fd, "password"),
    confirm: field(fd, "confirm"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { email, name, password } = parsed.data;
  const next = safeNext(field(fd, "tiep"));

  const existing = await prisma.user.findUnique({ where: { email }, select: { emailVerifiedAt: true } });
  if (existing?.emailVerifiedAt) {
    return { error: "Email này đã có tài khoản. Hãy đăng nhập, hoặc dùng “Quên mật khẩu”." };
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  // Email chưa có tài khoản: tạo mới. Đã có tài khoản chưa xác minh (gõ nhầm rồi bỏ dở, hoặc
  // người khác đăng ký trùng): KHÔNG ghi đè ở đây. Tên + mật khẩu mới nằm trong cookie chờ OTP,
  // chỉ được ghi vào tài khoản khi nhập đúng mã gửi về email (xem verifyEmail).
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, name, passwordHash },
  });

  const sent = await issueOtp(email, "VERIFY", await clientIp());
  // Đang phải chờ gửi lại thì mã trước vẫn dùng được, cứ chuyển sang trang nhập mã
  if (!sent.ok && !sent.retryAfter) return { error: sent.error };
  await setPendingOtp(email, "VERIFY", next, { name, hash: passwordHash });
  redirect("/xac-minh");
}

// ───────────────────────── Xác minh email ─────────────────────────

export async function verifyEmail(_: AuthState, fd: FormData): Promise<AuthState> {
  const pending = await getPendingOtp("VERIFY");
  if (!pending) return { error: "Phiên xác minh đã hết hạn. Vui lòng đăng nhập lại để nhận mã mới." };
  const code = otpSchema.safeParse(field(fd, "code"));
  if (!code.success) return { error: firstError(code.error) };

  const result = await checkOtp(pending.email, "VERIFY", code.data);
  if (!result.ok) return { error: result.error };

  // Đăng ký từ chính trình duyệt này thì áp tên + mật khẩu đã nhập lúc đăng ký
  // (người nhập đúng mã là chủ email). Đến từ trang đăng nhập thì giữ nguyên mật khẩu đang có.
  const user = await prisma.user.update({
    where: { email: pending.email },
    data: {
      emailVerifiedAt: new Date(),
      ...(pending.reg && { name: pending.reg.name, passwordHash: pending.reg.hash }),
    },
    select: { id: true, sessionVersion: true, lockedAt: true },
  });
  await clearPendingOtp();
  if (user.lockedAt) return { error: "Tài khoản đã bị khóa." };
  await startReaderSession(user.id, user.sessionVersion);
  redirect(safeNext(pending.next));
}

/** Gửi lại mã cho email đang chờ (dùng cho cả xác minh và quên mật khẩu). */
export async function resendOtp(_: AuthState, fd: FormData): Promise<AuthState> {
  const purpose = field(fd, "purpose") === "RESET" ? "RESET" : "VERIFY";
  const pending = await getPendingOtp(purpose);
  if (!pending) return { error: "Phiên đã hết hạn. Vui lòng làm lại từ đầu." };

  if (purpose === "RESET") {
    // Không để lộ email có tài khoản hay không: email không tồn tại vẫn báo "đã gửi"
    const user = await prisma.user.findUnique({ where: { email: pending.email }, select: { lockedAt: true } });
    if (!user || user.lockedAt) {
      await recordAttempt("otp", await clientIp());
      return { ok: "Đã gửi mã mới (nếu email có tài khoản).", retryAfter: 60 };
    }
  }
  const sent = await issueOtp(pending.email, purpose, await clientIp());
  if (!sent.ok) return { error: sent.error, retryAfter: sent.retryAfter };
  return { ok: "Đã gửi mã mới. Kiểm tra hộp thư (cả mục Spam/Quảng cáo).", retryAfter: 60 };
}

// ───────────────────────── Đăng nhập / đăng xuất ─────────────────────────

export async function login(_: AuthState, fd: FormData): Promise<AuthState> {
  const ip = await clientIp();
  if ((await countAttempts("reader", ip, LOGIN_WINDOW_MIN)) >= MAX_LOGIN_FAILS) {
    return { error: `Sai quá ${MAX_LOGIN_FAILS} lần. Thử lại sau ${LOGIN_WINDOW_MIN} phút.` };
  }

  const email = emailSchema.safeParse(field(fd, "email"));
  const password = field(fd, "password");
  const next = safeNext(field(fd, "tiep"));

  // Đếm thêm theo email: đăng nhập đúng tài khoản khác chỉ xóa bộ đếm theo IP,
  // nên không thể "reset" để dò mật khẩu một người cụ thể mãi được.
  const emailKey = email.success ? hashIp(`email:${email.data}`) : null;
  if (emailKey && (await countAttempts("reader-email", emailKey, LOGIN_WINDOW_MIN)) >= MAX_EMAIL_FAILS) {
    return { error: `Tài khoản này bị nhập sai mật khẩu quá nhiều lần. Thử lại sau ${LOGIN_WINDOW_MIN} phút, hoặc dùng “Quên mật khẩu”.` };
  }

  const user = email.success
    ? await prisma.user.findUnique({
        where: { email: email.data },
        select: { id: true, email: true, passwordHash: true, emailVerifiedAt: true, lockedAt: true, sessionVersion: true },
      })
    : null;
  const passOk = await bcrypt.compare(password, user?.passwordHash ?? (await getDummyHash()));
  if (!user || !passOk) {
    await recordAttempt("reader", ip);
    if (emailKey) await recordAttempt("reader-email", emailKey);
    return { error: "Sai email hoặc mật khẩu." };
  }
  await clearAttempts("reader", ip);
  if (emailKey) await clearAttempts("reader-email", emailKey);

  if (user.lockedAt) return { error: "Tài khoản đã bị khóa. Liên hệ quản trị viên nếu có nhầm lẫn." };

  if (!user.emailVerifiedAt) {
    const sent = await issueOtp(user.email, "VERIFY", ip);
    if (!sent.ok && !sent.retryAfter) return { error: sent.error };
    await setPendingOtp(user.email, "VERIFY", next);
    redirect("/xac-minh");
  }

  await startReaderSession(user.id, user.sessionVersion);
  redirect(next);
}

export async function logout(fd: FormData) {
  await endReaderSession();
  redirect(safeNext(field(fd, "tiep")));
}

/** Đăng xuất khỏi mọi thiết bị: tăng sessionVersion để mọi JWT cũ hết hiệu lực. */
export async function logoutEverywhere() {
  const user = await getCurrentUser();
  if (user) await prisma.user.update({ where: { id: user.id }, data: { sessionVersion: { increment: 1 } } });
  await endReaderSession();
  redirect("/dang-nhap");
}

// ───────────────────────── Quên mật khẩu ─────────────────────────

export async function requestPasswordReset(_: AuthState, fd: FormData): Promise<AuthState> {
  const email = emailSchema.safeParse(field(fd, "email"));
  if (!email.success) return { error: firstError(email.error) };
  const ip = await clientIp();

  const user = await prisma.user.findUnique({ where: { email: email.data }, select: { lockedAt: true } });
  if (user && !user.lockedAt) {
    const sent = await issueOtp(email.data, "RESET", ip);
    // Lỗi gửi email thật sự thì báo; còn "phải chờ" thì coi như đã gửi (mã trước vẫn dùng được)
    if (!sent.ok && !sent.retryAfter) return { error: sent.error };
  } else {
    // vẫn tính vào giới hạn theo IP để không dò được email bằng cách gửi liên tục
    if ((await countAttempts("otp", ip, 60)) >= 20) {
      return { error: "Bạn đã yêu cầu quá nhiều mã. Vui lòng thử lại sau 1 giờ." };
    }
    await recordAttempt("otp", ip);
  }
  await setPendingOtp(email.data, "RESET");
  redirect("/quen-mat-khau/dat-lai");
}

const ResetSchema = z
  .object({ code: otpSchema, password: passwordSchema, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { message: "Mật khẩu nhập lại không khớp", path: ["confirm"] });

export async function resetPassword(_: AuthState, fd: FormData): Promise<AuthState> {
  const pending = await getPendingOtp("RESET");
  if (!pending) return { error: "Phiên đặt lại mật khẩu đã hết hạn. Vui lòng nhập lại email." };
  const parsed = ResetSchema.safeParse({
    code: field(fd, "code"),
    password: field(fd, "password"),
    confirm: field(fd, "confirm"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const result = await checkOtp(pending.email, "RESET", parsed.data.code);
  if (!result.ok) return { error: result.error };

  const user = await prisma.user.update({
    where: { email: pending.email },
    data: {
      passwordHash: await bcrypt.hash(parsed.data.password, BCRYPT_ROUNDS),
      sessionVersion: { increment: 1 }, // đăng xuất mọi máy khác
      emailVerifiedAt: new Date(), // nhận được mã qua email nghĩa là email đúng của người này
    },
    select: { id: true, sessionVersion: true, lockedAt: true },
  });
  await clearPendingOtp();
  // chủ tài khoản đã chứng minh qua email: gỡ khóa "sai mật khẩu quá nhiều lần"
  await clearAttempts("reader-email", hashIp(`email:${pending.email}`));
  if (user.lockedAt) return { error: "Tài khoản đã bị khóa." };
  await startReaderSession(user.id, user.sessionVersion);
  redirect("/tai-khoan?doi-mat-khau=1");
}

// ───────────────────────── Trang tài khoản ─────────────────────────

export async function updateProfile(_: AuthState, fd: FormData): Promise<AuthState> {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap?tiep=/tai-khoan");
  const name = nameSchema.safeParse(field(fd, "name"));
  if (!name.success) return { error: firstError(name.error) };
  await prisma.user.update({ where: { id: user.id }, data: { name: name.data } });
  return { ok: "Đã lưu tên hiển thị." };
}

const ChangePasswordSchema = z
  .object({ current: z.string().min(1, "Chưa nhập mật khẩu hiện tại"), password: passwordSchema, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { message: "Mật khẩu nhập lại không khớp", path: ["confirm"] });

export async function changePassword(_: AuthState, fd: FormData): Promise<AuthState> {
  const current = await getCurrentUser();
  if (!current) redirect("/dang-nhap?tiep=/tai-khoan");
  const parsed = ChangePasswordSchema.safeParse({
    current: field(fd, "current"),
    password: field(fd, "password"),
    confirm: field(fd, "confirm"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const ip = await clientIp();
  if ((await countAttempts("reader", ip, LOGIN_WINDOW_MIN)) >= MAX_LOGIN_FAILS) {
    return { error: `Sai quá ${MAX_LOGIN_FAILS} lần. Thử lại sau ${LOGIN_WINDOW_MIN} phút.` };
  }
  const row = await prisma.user.findUniqueOrThrow({ where: { id: current.id }, select: { passwordHash: true } });
  if (!(await bcrypt.compare(parsed.data.current, row.passwordHash))) {
    await recordAttempt("reader", ip);
    return { error: "Mật khẩu hiện tại không đúng." };
  }

  const user = await prisma.user.update({
    where: { id: current.id },
    data: {
      passwordHash: await bcrypt.hash(parsed.data.password, BCRYPT_ROUNDS),
      sessionVersion: { increment: 1 },
    },
    select: { id: true, sessionVersion: true },
  });
  // máy này nhận JWT mới, các máy khác bị đăng xuất
  await startReaderSession(user.id, user.sessionVersion);
  return { ok: "Đã đổi mật khẩu. Các thiết bị khác đã được đăng xuất." };
}
