"use client";

import { useState } from "react";

type Day = { date: string; views: number; clicks: number };

/** Biểu đồ cột lượt đọc theo ngày; rê chuột/chạm vào cột để xem chi tiết. */
export function ViewsChart({ days }: { days: Day[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d.views));
  const niceMax = niceCeil(max);
  const fmt = (d: string) => d.slice(8, 10) + "/" + d.slice(5, 7);
  const h = hover !== null ? days[hover] : null;

  return (
    <div>
      <div className="relative h-48 pl-8">
        {/* lưới & trục y */}
        {[1, 0.5, 0].map((f) => (
          <div key={f} className="absolute inset-x-0 pl-8" style={{ bottom: `${f * 100}%` }}>
            <span className="absolute left-0 -translate-y-1/2 text-[11px] tabular-nums text-ink-soft/70">
              {Math.round(niceMax * f).toLocaleString("vi-VN")}
            </span>
            <div className={`h-px ${f === 0 ? "bg-ink-soft/30" : "bg-gold/20"}`} />
          </div>
        ))}

        {/* cột */}
        <div className="absolute inset-0 left-8 flex items-end gap-[2px]">
          {days.map((d, i) => (
            <button
              key={d.date}
              type="button"
              className="group relative flex h-full flex-1 items-end focus:outline-none"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              aria-label={`${fmt(d.date)}: ${d.views} lượt đọc, ${d.clicks} lượt bấm link`}
            >
              <span
                className={`mx-auto block w-full max-w-7 rounded-t-[4px] transition-colors ${
                  hover === i ? "bg-son-light" : "bg-son"
                }`}
                style={{ height: `${(d.views / niceMax) * 100}%`, minHeight: d.views ? 2 : 0 }}
              />
            </button>
          ))}
        </div>

        {h && hover !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-md border border-gold/50 bg-paper-3 px-3 py-2 text-xs shadow-lg"
            style={{ left: `calc(2rem + (100% - 2rem) * ${(hover + 0.5) / days.length})` }}
          >
            <p className="font-semibold text-ink">{fmt(h.date)}</p>
            <p className="text-ink-soft">
              Lượt đọc: <span className="font-semibold tabular-nums text-ink">{h.views.toLocaleString("vi-VN")}</span>
            </p>
            <p className="text-ink-soft">
              Bấm link: <span className="font-semibold tabular-nums text-ink">{h.clicks.toLocaleString("vi-VN")}</span>
            </p>
          </div>
        )}
      </div>

      {/* trục x */}
      <div className="mt-2 flex gap-[2px] pl-8 text-[11px] text-ink-soft/70">
        {days.map((d, i) => (
          <span key={d.date} className="flex-1 text-center tabular-nums">
            {(days.length - 1 - i) % 2 === 0 ? fmt(d.date) : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

function niceCeil(n: number) {
  // luôn là số chẵn để vạch giữa là số nguyên
  if (n <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(n));
  const m = n / p;
  return (m <= 2 ? 2 : m <= 4 ? 4 : m <= 6 ? 6 : m <= 8 ? 8 : 10) * p;
}
