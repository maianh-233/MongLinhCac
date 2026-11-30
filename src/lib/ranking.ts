// Bảng xếp hạng theo lượt đọc trong kỳ (Ngày / Tuần / Tháng), lấy từ StoryDailyStat.
import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";
import { storyCardSelect } from "./related";
import { vnDate } from "./text";

export const RANKING_RANGES = {
  ngay: { label: "Ngày", period: "hôm nay", days: 1 },
  tuan: { label: "Tuần", period: "7 ngày qua", days: 7 },
  thang: { label: "Tháng", period: "30 ngày qua", days: 30 },
} as const;

export type RankingRange = keyof typeof RANKING_RANGES;

export function parseRange(v: unknown): RankingRange {
  return typeof v === "string" && v in RANKING_RANGES ? (v as RankingRange) : "ngay";
}

export type RankedStory = {
  slug: string;
  title: string;
  author: string;
  coverUrl: string;
  status: "ONGOING" | "COMPLETED";
  ratingSum: number;
  ratingCount: number;
  chapters: number;
  /** Lượt đọc trong kỳ */
  periodViews: number;
};

/** Làm mới bảng xếp hạng sau ngần này giây */
const REVALIDATE_SECONDS = 300;

// Ngày bắt đầu nằm trong tham số nên cũng nằm trong khóa cache: qua 0 giờ là tự sang bảng mới.
const cachedRanking = unstable_cache(
  async (from: string, limit: number): Promise<RankedStory[]> => {
    const groups = await prisma.storyDailyStat.groupBy({
      by: ["storyId"],
      where: { date: { gte: from }, views: { gt: 0 } },
      _sum: { views: true },
      orderBy: [{ _sum: { views: "desc" } }, { storyId: "asc" }],
      take: limit,
    });
    if (groups.length === 0) return [];
    const stories = await prisma.story.findMany({
      where: { id: { in: groups.map((g) => g.storyId) } },
      select: { ...storyCardSelect, id: true },
    });
    const byId = new Map(stories.map((s) => [s.id, s]));
    return groups.flatMap((g) => {
      const s = byId.get(g.storyId);
      if (!s) return []; // truyện vừa bị xóa
      return [
        {
          slug: s.slug,
          title: s.title,
          author: s.author,
          coverUrl: s.coverUrl,
          status: s.status,
          ratingSum: s.ratingSum,
          ratingCount: s.ratingCount,
          chapters: s._count.chapters,
          periodViews: g._sum.views ?? 0,
        },
      ];
    });
  },
  ["ranking-v1"],
  { revalidate: REVALIDATE_SECONDS, tags: ["ranking"] },
);

/** Top `limit` truyện đọc nhiều nhất trong kỳ (giờ Việt Nam). Cache 5 phút. */
export function getRanking(range: RankingRange, limit = 20) {
  const days = RANKING_RANGES[range].days;
  const from = vnDate(new Date(Date.now() - (days - 1) * 86_400_000));
  return cachedRanking(from, limit);
}
