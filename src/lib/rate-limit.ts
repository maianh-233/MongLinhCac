// Giới hạn số lần làm một việc theo IP, ghi vào bảng LoginAttempt (không cần Redis).
import { prisma } from "./prisma";

export type RateScope = "admin" | "reader" | "otp" | "report";

/** Số lần IP này đã làm việc `scope` trong `windowMin` phút gần nhất. */
export function countAttempts(scope: RateScope, ip: string, windowMin: number) {
  const since = new Date(Date.now() - windowMin * 60_000);
  return prisma.loginAttempt.count({ where: { scope, ip, createdAt: { gte: since } } });
}

/** Ghi thêm một lần, đồng thời dọn bản ghi cũ hơn 1 ngày. */
export async function recordAttempt(scope: RateScope, ip: string) {
  await prisma.loginAttempt.create({ data: { scope, ip } });
  await prisma.loginAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 86_400_000) } } });
}

/** Xóa các lần đã ghi (vd. đăng nhập đúng thì xóa các lần sai trước đó). */
export function clearAttempts(scope: RateScope, ip: string) {
  return prisma.loginAttempt.deleteMany({ where: { scope, ip } });
}
