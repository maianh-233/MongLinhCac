// Nhớ email đang chờ nhập OTP bằng cookie httpOnly ngắn hạn (không đưa email lên URL).
import { cookies } from "next/headers";
import { z } from "zod";
import type { OtpPurpose } from "@/generated/prisma/client";

const COOKIE = "mlc_otp";
const Pending = z.object({ email: z.email(), purpose: z.enum(["VERIFY", "RESET"]), next: z.string().max(500) });
export type PendingOtp = z.infer<typeof Pending>;

export async function setPendingOtp(email: string, purpose: OtpPurpose, next = "/") {
  (await cookies()).set(COOKIE, JSON.stringify({ email, purpose, next }), {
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
