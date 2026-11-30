// Các mảnh giao diện dùng chung cho trang Bảng xếp hạng và khối top 5 ở trang chủ.
import Link from "next/link";
import { StoryCover } from "@/components/StoryCover";
import type { RankedStory } from "@/lib/ranking";
import { STATUS_LABEL, formatRating } from "@/lib/text";

/** Danh hiệu ba hạng đầu, theo khoa bảng xưa */
export const TOP_TITLES = ["Trạng nguyên", "Bảng nhãn", "Thám hoa"] as const;

export function RankStats({ s, className = "" }: { s: RankedStory; className?: string }) {
  const rating = formatRating(s.ratingSum, s.ratingCount);
  return (
    <p className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-soft ${className}`}>
      <span className="font-semibold text-son-dark">{s.periodViews.toLocaleString("vi-VN")} lượt đọc</span>
      {rating && (
        <>
          <span aria-hidden>·</span>
          <span className="text-gold-dark" title={`${s.ratingCount} lượt đánh giá`}>
            <span aria-hidden>★</span> {rating}
            <span className="sr-only"> trên 5 sao</span>
          </span>
        </>
      )}
      <span aria-hidden>·</span>
      <span>{s.chapters} chương</span>
    </p>
  );
}

/** Một dòng trong danh sách (hạng 4 trở đi, hoặc khối top 5 trang chủ) */
export function RankRow({ s, rank, cover = true }: { s: RankedStory; rank: number; cover?: boolean }) {
  return (
    <li>
      <Link href={`/truyen/${s.slug}`} className="group flex items-center gap-3 py-2.5">
        <span
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-full font-serif text-sm font-bold tabular-nums ${
            rank <= 3 ? "bg-son text-gold-light" : "bg-paper-2 text-son-dark"
          }`}
        >
          <span className="sr-only">Hạng </span>
          {rank}
        </span>
        {cover && <StoryCover title={s.title} coverUrl={s.coverUrl} className="w-10 shrink-0" />}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-serif font-bold text-ink group-hover:text-son">{s.title}</span>
          <RankStats s={s} />
        </span>
        <span className={`hidden shrink-0 text-xs sm:block ${s.status === "COMPLETED" ? "text-jade" : "text-son"}`}>
          {STATUS_LABEL[s.status]}
        </span>
      </Link>
    </li>
  );
}
