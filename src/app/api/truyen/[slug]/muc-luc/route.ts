import { prisma } from "@/lib/prisma";

export type TocItem = { n: number; t: string };

/**
 * Mục lục rút gọn của một truyện, dùng cho ngăn kéo mục lục trong trang đọc.
 * CDN giữ 5 phút (chương mới hiện chậm tối đa 5 phút), hết hạn thì vẫn trả bản cũ trong lúc lấy bản mới.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/truyen/[slug]/muc-luc">) {
  const { slug } = await ctx.params;
  const story = await prisma.story.findUnique({
    where: { slug },
    select: { chapters: { orderBy: { number: "asc" }, select: { number: true, title: true } } },
  });
  if (!story) return Response.json({ error: "Không tìm thấy truyện" }, { status: 404 });

  const chapters: TocItem[] = story.chapters.map((c) => ({ n: c.number, t: c.title }));
  return Response.json(
    { chapters },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=3600" } },
  );
}
