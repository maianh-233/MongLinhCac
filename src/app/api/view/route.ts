import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { vnDate } from "@/lib/text";
import { clientIp, hashIp } from "@/lib/client-ip";
import { countAttempts, recordAttempt } from "@/lib/rate-limit";

const Body = z.object({ chapterId: z.number().int().positive() });

/** Một IP được tính tối đa chừng này lượt đọc mỗi giờ (đọc nhanh cỡ nào cũng không vượt), để không bơm khống bảng xếp hạng */
const VIEWS_PER_HOUR = 120;

/** Ghi một lượt đọc chương (trình duyệt gửi khi chương được mở). */
export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });

  const chapter = await prisma.chapter.findUnique({
    where: { id: parsed.data.chapterId },
    select: { id: true, storyId: true },
  });
  if (!chapter) return new Response(null, { status: 404 });

  // Quá giới hạn: vẫn trả 204 như bình thường, chỉ là không cộng lượt đọc
  const ipKey = hashIp(await clientIp());
  if ((await countAttempts("view", ipKey, 60)) >= VIEWS_PER_HOUR) return new Response(null, { status: 204 });
  await recordAttempt("view", ipKey);

  const date = vnDate();
  await prisma.$transaction([
    prisma.chapter.update({ where: { id: chapter.id }, data: { views: { increment: 1 } } }),
    // Dùng SQL thô để không đổi updatedAt của truyện (trang chủ sắp xếp theo "mới cập nhật")
    prisma.$executeRaw`UPDATE "Story" SET "views" = "views" + 1 WHERE "id" = ${chapter.storyId}`,
    prisma.dailyStat.upsert({ where: { date }, create: { date, views: 1 }, update: { views: { increment: 1 } } }),
    // Lượt đọc theo ngày của từng truyện, cho bảng xếp hạng
    prisma.storyDailyStat.upsert({
      where: { storyId_date: { storyId: chapter.storyId, date } },
      create: { storyId: chapter.storyId, date, views: 1 },
      update: { views: { increment: 1 } },
    }),
  ]);
  return new Response(null, { status: 204 });
}
