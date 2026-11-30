"use server";

// Chấm sao cho truyện. Chỉ tài khoản độc giả đã xác minh email mới chấm được.
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getVerifiedUser } from "@/lib/reader-auth";

export type RateResult =
  | { ok: true; sum: number; count: number; mine: number }
  | { ok: false; error: string; needLogin?: boolean };

const Input = z.object({
  storyId: z.number().int().positive(),
  stars: z.number().int().min(1).max(5),
});

/**
 * Chấm (hoặc chấm lại) số sao cho truyện, trả về tổng mới để giao diện cập nhật ngay.
 * `ratingSum`/`ratingCount` của Story được cộng trong cùng transaction với dòng Rating;
 * chấm lại thì chỉ cộng phần chênh lệch, số lượt giữ nguyên.
 */
export async function rateStory(storyId: number, stars: number): Promise<RateResult> {
  const parsed = Input.safeParse({ storyId, stars });
  if (!parsed.success) return { ok: false, error: "Số sao không hợp lệ." };

  const user = await getVerifiedUser();
  if (!user) return { ok: false, error: "Đăng nhập để đánh giá.", needLogin: true };

  const { storyId: id, stars: value } = parsed.data;
  const result = await prisma.$transaction(async (tx) => {
    // Khóa dòng truyện: hai lượt chấm cùng lúc (kể cả của cùng một người, bấm liên tục)
    // phải chạy lần lượt, nếu không phần chênh lệch có thể bị cộng sai.
    const locked = await tx.$queryRaw<{ id: number }[]>`SELECT "id" FROM "Story" WHERE "id" = ${id} FOR UPDATE`;
    if (locked.length === 0) return null;

    const prev = await tx.rating.findUnique({
      where: { storyId_userId: { storyId: id, userId: user.id } },
      select: { stars: true },
    });
    await tx.rating.upsert({
      where: { storyId_userId: { storyId: id, userId: user.id } },
      create: { storyId: id, userId: user.id, stars: value },
      update: { stars: value },
    });

    const addSum = value - (prev?.stars ?? 0);
    const addCount = prev ? 0 : 1;
    // SQL thô để không đổi updatedAt của truyện (trang chủ sắp theo "mới cập nhật"), giống /api/view
    const rows = await tx.$queryRaw<{ ratingSum: number; ratingCount: number }[]>`
      UPDATE "Story"
      SET "ratingSum" = "ratingSum" + ${addSum}, "ratingCount" = "ratingCount" + ${addCount}
      WHERE "id" = ${id}
      RETURNING "ratingSum", "ratingCount"`;
    return rows[0];
  });

  if (!result) return { ok: false, error: "Không tìm thấy truyện." };
  return { ok: true, sum: Number(result.ratingSum), count: Number(result.ratingCount), mine: value };
}
