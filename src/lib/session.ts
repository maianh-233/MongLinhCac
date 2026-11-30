// Phiên đăng nhập admin: cookie chứa JWT ký bằng SESSION_SECRET.
// File này không dùng Node API nên chạy được cả trong proxy.ts.
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "mlc_admin";
export const SESSION_DAYS = 7;

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET chưa được đặt hoặc ngắn hơn 32 ký tự");
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(username: string) {
  return new SignJWT({ sub: username, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(key());
}

export async function verifySessionToken(token: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (payload.role !== "admin" || payload.sub !== process.env.ADMIN_USERNAME) return null;
    return { username: payload.sub };
  } catch {
    return null;
  }
}

// ───────────────────────── Phiên độc giả ─────────────────────────
// Cookie riêng, không dùng lẫn với admin. JWT chứa id tài khoản + sessionVersion;
// đổi mật khẩu / đăng xuất mọi nơi / bị khóa thì sessionVersion tăng và JWT cũ hết hiệu lực
// (kiểm tra trong getCurrentUser ở reader-auth.ts).

export const READER_COOKIE = "mlc_reader";
export const READER_DAYS = 30;
/** JWT còn ít hơn số ngày này thì proxy tự cấp JWT mới */
export const READER_RENEW_DAYS = 7;

export type ReaderToken = { userId: number; version: number; exp: number };

export async function signReaderSession(userId: number, version: number) {
  return new SignJWT({ role: "reader", v: version })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${READER_DAYS}d`)
    .sign(key());
}

export async function verifyReaderToken(token: string | undefined): Promise<ReaderToken | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    const userId = Number(payload.sub);
    if (payload.role !== "reader" || !Number.isInteger(userId) || userId <= 0) return null;
    if (typeof payload.v !== "number" || typeof payload.exp !== "number") return null;
    return { userId, version: payload.v, exp: payload.exp };
  } catch {
    return null;
  }
}

export const readerCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: READER_DAYS * 86_400,
};
