import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { vnDate } from "@/lib/text";

const Body = z.object({ chapterId: z.number().int().positive() });

/** Ghi một lượt đọc chương (trình duyệt gửi khi chương được mở). */
export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });

  const chapter = await prisma.chapter.findUnique({
    where: { id: parsed.data.chapterId },
    select: { id: true, storyId: true },
  });
  if (!chapter) return new Response(null, { status: 404 });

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
