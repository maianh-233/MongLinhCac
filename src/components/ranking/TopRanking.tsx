"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Trophy } from "lucide-react";
import type { RankedStory, RankingRange } from "@/lib/ranking";
import { RankRow } from "./RankingParts";

const TABS: { id: RankingRange; label: string }[] = [
  { id: "ngay", label: "Ngày" },
  { id: "tuan", label: "Tuần" },
  { id: "thang", label: "Tháng" },
];

/** Khối top 5 trên trang chủ: đổi tab Ngày/Tuần/Tháng ngay trên trình duyệt (dữ liệu tải sẵn cả ba). */
export function TopRanking({ data }: { data: Record<RankingRange, RankedStory[]> }) {
  const [tab, setTab] = useState<RankingRange>(data.ngay.length ? "ngay" : data.tuan.length ? "tuan" : "thang");
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const list = data[tab];

  // Phím mũi tên trái/phải chuyển tab (chuẩn ARIA tabs)
  function onKeyDown(e: React.KeyboardEvent, i: number) {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = (i + d + TABS.length) % TABS.length;
    setTab(TABS[next].id);
    tabs.current[next]?.focus();
  }

  return (
    <section className="frame p-4 sm:p-5" aria-labelledby="top-title">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h2 id="top-title" className="flex items-center gap-2 font-serif text-lg font-bold text-son-dark">
          <Trophy size={18} className="text-gold-dark" aria-hidden /> Đọc nhiều nhất
        </h2>
        <div role="tablist" aria-label="Khoảng thời gian" className="flex gap-1">
          {TABS.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`top-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls="top-panel"
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => setTab(t.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`rounded-sm border px-3 py-1 text-sm ${
                tab === t.id ? "border-son bg-son text-gold-light" : "border-gold/60 hover:border-son"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div id="top-panel" role="tabpanel" aria-labelledby={`top-tab-${tab}`}>
        {list.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-soft">Chưa có dữ liệu, quay lại sau nhé.</p>
        ) : (
          <ol className="divide-y divide-gold/30">
            {list.map((s, i) => (
              <RankRow key={s.slug} s={s} rank={i + 1} cover={false} />
            ))}
          </ol>
        )}
      </div>
      <p className="mt-2 text-right">
        <Link href={tab === "ngay" ? "/bang-xep-hang" : `/bang-xep-hang?k=${tab}`} className="text-sm font-medium text-son hover:underline">
          Xem bảng xếp hạng ›
        </Link>
      </p>
    </section>
  );
}
