// Gợi ý "Truyện tương tự" theo thể loại.
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "./prisma";

/** Các cột StoryCard cần. Mọi chỗ lấy truyện để hiện bằng StoryCard nên dùng chung cái này. */
export const storyCardSelect = {
  slug: true,
  title: true,
  author: true,
  coverUrl: true,
  status: true,
  ratingSum: true,
  ratingCount: true,
  _count: { select: { chapters: true } },
} satisfies Prisma.StorySelect;

export type StoryCardData = Prisma.StoryGetPayload<{ select: typeof storyCardSelect }>;

/** Xét tối đa ngần này truyện cùng thể loại (xem nhiều nhất) rồi mới sắp theo độ trùng thể loại */
const CANDIDATES = 60;

/**
 * Truyện tương tự: chung ít nhất 1 thể loại, bỏ truyện đang xem,
 * sắp theo số thể loại trùng rồi đến lượt xem. Thiếu thì thêm truyện xem nhiều cho đủ.
 */
export async function getRelatedStories(story: { id: number; genres: string[] }, limit = 6): Promise<StoryCardData[]> {
  const candidates = story.genres.length
    ? await prisma.story.findMany({
        where: { id: { not: story.id }, genres: { hasSome: story.genres } },
        orderBy: [{ views: "desc" }, { id: "desc" }],
        take: CANDIDATES,
        select: { ...storyCardSelect, id: true, genres: true },
      })
    : [];

  const mine = new Set(story.genres);
  const overlap = (genres: string[]) => genres.filter((g) => mine.has(g)).length;
  // sort ổn định: cùng số thể loại trùng thì giữ thứ tự lượt xem từ DB
  const picked: (StoryCardData & { id: number })[] = candidates
    .map((s) => ({ s, n: overlap(s.genres) }))
    .sort((a, b) => b.n - a.n)
    .slice(0, limit)
    .map(({ s }) => s);

  if (picked.length < limit) {
    const fill = await prisma.story.findMany({
      where: { id: { notIn: [story.id, ...picked.map((s) => s.id)] } },
      orderBy: [{ views: "desc" }, { id: "desc" }],
      take: limit - picked.length,
      select: { ...storyCardSelect, id: true },
    });
    picked.push(...fill);
  }
  return picked;
}
