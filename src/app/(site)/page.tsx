import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/text";
import { StoryCard } from "@/components/StoryCard";
import { storyCardSelect } from "@/lib/related";
import { getRanking } from "@/lib/ranking";
import { TopRanking } from "@/components/ranking/TopRanking";
import { FeaturedStories } from "@/components/FeaturedStories";
import { FestivalBanner } from "@/components/festival/FestivalBanner";
import { FEATURED_LIMIT, getSettings } from "@/lib/settings";
import { getFestival } from "@/lib/festivals";
import type { Prisma } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const genre = typeof sp.the === "string" ? sp.the : "";
  const page = Math.max(1, Number(sp.trang) || 1);

  const where: Prisma.StoryWhereInput = {};
  if (q) {
    const qSlug = slugify(q);
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { author: { contains: q, mode: "insensitive" } },
      ...(qSlug ? [{ slug: { contains: qSlug } }] : []),
    ];
  }
  if (genre) where.genres = { has: genre };
  // Trang chủ "sạch" (không tìm, không lọc, trang 1) mới hiện lời chúc lễ và truyện đề cử
  const isLanding = !q && !genre && page === 1;

  const [stories, total, allGenres, featured, settings, top] = await Promise.all([
    prisma.story.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: storyCardSelect,
    }),
    prisma.story.count({ where }),
    prisma.story.findMany({ select: { genres: true } }),
    isLanding
      ? prisma.story.findMany({
          where: { pinnedAt: { not: null } },
          orderBy: { pinnedAt: "desc" },
          take: FEATURED_LIMIT,
          select: {
            slug: true,
            title: true,
            author: true,
            coverUrl: true,
            description: true,
            status: true,
            _count: { select: { chapters: true } },
          },
        })
      : [],
    getSettings(),
    isLanding
      ? Promise.all([getRanking("ngay", 5), getRanking("tuan", 5), getRanking("thang", 5)]).then(
          ([ngay, tuan, thang]) => ({ ngay, tuan, thang }),
        )
      : null,
  ]);
  const festival = isLanding ? getFestival(settings.festival) : null;
  const genres = [...new Set(allGenres.flatMap((s) => s.genres))].sort((a, b) => a.localeCompare(b, "vi"));
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const link = (params: { the?: string; trang?: number }) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    const g = params.the ?? genre;
    if (g) u.set("the", g);
    if (params.trang && params.trang > 1) u.set("trang", String(params.trang));
    const s = u.toString();
    return s ? `/?${s}` : "/";
  };

  return (
    <div className="space-y-8">
      {festival && <FestivalBanner festival={festival} greeting={settings.festivalGreeting} />}

      <section className="frame px-5 py-8 text-center sm:px-10">
        <p className="text-sm tracking-[0.3em] text-gold-dark">— 夢 靈 閣 —</p>
        <h1 className="mt-2 font-serif text-3xl font-bold text-son-dark sm:text-4xl">Kho truyện Mộng Linh Các</h1>
        <p className="mx-auto mt-3 max-w-xl text-ink-soft">
          Đọc truyện miễn phí, hoặc bật giọng đọc để <strong className="text-son">nghe truyện</strong> như nghe kể chuyện.
        </p>
        <form action="/" className="mx-auto mt-6 flex max-w-lg gap-2">
          {genre && <input type="hidden" name="the" value={genre} />}
          <input name="q" defaultValue={q} placeholder="Tìm tên truyện, tác giả…" className="input" aria-label="Tìm truyện" />
          <button className="btn-son shrink-0">Tìm</button>
        </form>
      </section>

      {genres.length > 0 && (
        <nav aria-label="Thể loại" className="flex flex-wrap gap-2">
          <Link href={link({ the: "" })} className={chip(!genre)}>
            Tất cả
          </Link>
          {genres.map((g) => (
            <Link key={g} href={link({ the: g })} className={chip(genre === g)}>
              {g}
            </Link>
          ))}
        </nav>
      )}

      {featured.length > 0 && <FeaturedStories stories={featured} />}

      {top && (top.ngay.length > 0 || top.tuan.length > 0 || top.thang.length > 0) && <TopRanking data={top} />}

      <section>
        <h2 className="heading-orn mb-6 text-xl">
          {q ? `Kết quả cho “${q}”` : genre ? `Thể loại: ${genre}` : "Mới cập nhật"}
        </h2>
        {stories.length === 0 ? (
          <p className="py-12 text-center text-ink-soft">Chưa có truyện nào{q || genre ? " phù hợp" : ""}.</p>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {stories.map((s) => (
              <StoryCard key={s.slug} story={s} />
            ))}
          </div>
        )}
      </section>

      {totalPages > 1 && (
        <nav className="flex items-center justify-center gap-3" aria-label="Phân trang">
          <Link href={link({ trang: page - 1 })} className="btn-ghost" aria-disabled={page <= 1}>
            ‹ Trước
          </Link>
          <span className="text-sm text-ink-soft">
            Trang {page}/{totalPages}
          </span>
          <Link href={link({ trang: page + 1 })} className="btn-ghost" aria-disabled={page >= totalPages}>
            Sau ›
          </Link>
        </nav>
      )}
    </div>
  );
}

function chip(active: boolean) {
  return `rounded-sm border px-3 py-1 text-sm transition-colors ${
    active ? "border-son bg-son text-gold-light" : "border-gold/60 bg-paper-3/70 text-ink-soft hover:border-son hover:text-son"
  }`;
}
