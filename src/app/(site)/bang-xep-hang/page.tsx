import type { Metadata } from "next";
import Link from "next/link";
import { RANKING_RANGES, type RankedStory, type RankingRange, getRanking, parseRange } from "@/lib/ranking";
import { StoryCover } from "@/components/StoryCover";
import { Seal } from "@/components/Seal";
import { RankRow, RankStats, TOP_TITLES } from "@/components/ranking/RankingParts";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bảng xếp hạng",
  description: "Những truyện được đọc nhiều nhất hôm nay, trong tuần và trong tháng trên Mộng Linh Các.",
  alternates: { canonical: "/bang-xep-hang" },
};

export default async function RankingPage({ searchParams }: PageProps<"/bang-xep-hang">) {
  const range = parseRange((await searchParams).k);
  const list = await getRanking(range, 20);
  const [top, rest] = [list.slice(0, 3), list.slice(3)];

  return (
    <div className="space-y-8">
      <header className="text-center">
        <h1 className="font-serif text-3xl font-bold text-son-dark">Bảng xếp hạng</h1>
        <p className="mt-1 text-ink-soft">Truyện được đọc nhiều nhất {RANKING_RANGES[range].period}</p>
      </header>

      <RangeTabs current={range} />

      {list.length === 0 ? (
        <div className="frame flex flex-col items-center gap-3 px-4 py-12 text-center text-ink-soft">
          <Seal size={48} char="榜" />
          <p>Chưa có dữ liệu, quay lại sau nhé.</p>
        </div>
      ) : (
        <>
          <GoldBoard top={top} />
          {rest.length > 0 && (
            <ol className="frame divide-y divide-gold/30 px-4 sm:px-6" start={4}>
              {rest.map((s, i) => (
                <RankRow key={s.slug} s={s} rank={i + 4} />
              ))}
            </ol>
          )}
        </>
      )}
      <p className="text-center text-xs text-ink-soft">Bảng được cập nhật khoảng 5 phút một lần, tính theo giờ Việt Nam.</p>
    </div>
  );
}

function RangeTabs({ current }: { current: RankingRange }) {
  return (
    <nav className="flex justify-center gap-1" aria-label="Khoảng thời gian">
      {(Object.keys(RANKING_RANGES) as RankingRange[]).map((k) => (
        <Link
          key={k}
          href={k === "ngay" ? "/bang-xep-hang" : `/bang-xep-hang?k=${k}`}
          aria-current={k === current ? "page" : undefined}
          className={`min-w-20 rounded-sm border px-4 py-1.5 text-center font-medium ${
            k === current ? "border-son bg-son text-gold-light" : "border-gold/60 hover:border-son"
          }`}
        >
          {RANKING_RANGES[k].label}
        </Link>
      ))}
    </nav>
  );
}

/** Bảng vàng: ba hạng đầu. Màn rộng thì Trạng nguyên đứng giữa, cao hơn hai bên. */
function GoldBoard({ top }: { top: RankedStory[] }) {
  // thứ tự hiển thị trên màn rộng: hạng 2 · hạng 1 · hạng 3
  const order = ["md:order-2", "md:order-1", "md:order-3"];
  return (
    <section
      aria-label="Bảng vàng"
      className="relative overflow-hidden rounded-sm border-2 border-gold bg-gradient-to-b from-son-dark to-son-deep px-4 pb-6 pt-5 text-gold-light shadow-[0_18px_40px_-24px_rgba(74,9,12,0.9)] sm:px-8"
    >
      <div className="pattern-clouds absolute inset-0 opacity-70" aria-hidden />
      <div className="pointer-events-none absolute inset-1.5 border border-gold/50" aria-hidden />
      <h2 className="relative mb-5 text-center font-serif text-xl font-bold tracking-[0.3em] text-gold">金 榜</h2>
      <ol className="relative grid gap-4 md:flex md:items-end md:justify-center">
        {top.map((s, i) => (
          <li key={s.slug} className={`md:w-1/3 md:max-w-xs ${order[i]}`}>
            <Link
              href={`/truyen/${s.slug}`}
              className={`group flex items-center gap-4 rounded-sm border border-gold/50 bg-paper/95 p-3 text-ink transition-transform hover:-translate-y-0.5 md:flex-col md:p-4 md:text-center ${
                i === 0 ? "md:pb-6 md:pt-6 ring-2 ring-gold" : ""
              }`}
            >
              <StoryCover title={s.title} coverUrl={s.coverUrl} className={`shrink-0 ${i === 0 ? "w-24 md:w-36" : "w-20 md:w-28"}`} />
              <span className="min-w-0 flex-1 md:w-full">
                <span className="mb-1 inline-flex items-center gap-1.5 rounded-sm bg-son px-2 py-0.5 text-xs font-semibold tracking-wider text-gold-light">
                  <span className="font-serif">{i + 1}</span> · {TOP_TITLES[i]}
                </span>
                <span className="block line-clamp-2 font-serif text-lg font-bold leading-snug group-hover:text-son">{s.title}</span>
                {s.author && <span className="block truncate text-sm text-ink-soft">{s.author}</span>}
                <RankStats s={s} className="mt-1 md:justify-center" />
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
