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
