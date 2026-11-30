// Đăng nhập độc giả: đọc JWT trong cookie và đối chiếu với DB.
import { cache } from "react";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { READER_COOKIE, readerCookieOptions, signReaderSession, verifyReaderToken } from "./session";

export type CurrentUser = {
  id: number;
  email: string;
  name: string;
  verified: boolean;
};

/**
 * Độc giả đang đăng nhập, hoặc null.
 * JWT hợp lệ chưa đủ: tài khoản phải còn tồn tại, chưa bị khóa và sessionVersion phải khớp.
 * Bọc `cache()` nên trong một lần render gọi bao nhiêu lần cũng chỉ tra DB một lần.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = await verifyReaderToken((await cookies()).get(READER_COOKIE)?.value);
  if (!token) return null;
  const user = await prisma.user.findUnique({
    where: { id: token.userId },
    select: { id: true, email: true, name: true, emailVerifiedAt: true, lockedAt: true, sessionVersion: true },
  });
  if (!user || user.lockedAt || user.sessionVersion !== token.version) return null;
  return { id: user.id, email: user.email, name: user.name, verified: !!user.emailVerifiedAt };
});

/** Dùng trong server action cần đăng nhập (chấm sao, bình luận...): chỉ nhận tài khoản đã xác minh. */
export async function getVerifiedUser() {
  const user = await getCurrentUser();
  return user?.verified ? user : null;
}

/** Cấp JWT mới và ghi cookie. Chỉ gọi trong server action / route handler. */
export async function startReaderSession(userId: number, sessionVersion: number) {
  (await cookies()).set(READER_COOKIE, await signReaderSession(userId, sessionVersion), readerCookieOptions);
}

export async function endReaderSession() {
  (await cookies()).delete(READER_COOKIE);
}
