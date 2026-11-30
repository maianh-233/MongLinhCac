import Link from "next/link";

type Props = {
  page: number;
  totalPages: number;
  /** Đường dẫn tới trang số `p` */
  href: (p: number) => string;
  label?: string;
  className?: string;
};

/**
 * Phân trang dùng chung cho trang độc giả.
 * - Điện thoại: gọn, chỉ "‹ Trước · Trang x/y · Sau ›" (nút to, dễ bấm).
 * - Máy tính (md trở lên): thêm dãy số trang, trang xa thì rút thành "…".
 */
export function Pagination({ page, totalPages, href, label = "Phân trang", className = "" }: Props) {
  if (totalPages <= 1) return null;
  const prev = page > 1 ? page - 1 : null;
  const next = page < totalPages ? page + 1 : null;

  return (
    <nav aria-label={label} className={`flex items-center justify-center gap-2 ${className}`}>
      <Step to={prev} href={href} rel="prev">
        ‹ <span className="max-[359px]:sr-only">Trước</span>
      </Step>

      <span className="px-1 text-sm text-ink-soft md:hidden">
        Trang {page}/{totalPages}
      </span>

      <ul className="hidden items-center gap-1.5 md:flex">
        {pageWindow(page, totalPages).map((p, i) =>
          p === null ? (
            <li key={`gap-${i}`} aria-hidden className="px-1 text-ink-soft">
              …
            </li>
          ) : (
            <li key={p}>
              <Link
                href={href(p)}
                aria-current={p === page ? "page" : undefined}
                aria-label={`Trang ${p}`}
                className={`inline-flex h-10 min-w-10 items-center justify-center rounded-sm border px-2 text-sm transition-colors ${
                  p === page
                    ? "border-son bg-son font-semibold text-gold-light"
                    : "border-gold/60 bg-paper-3/70 hover:border-son hover:text-son"
                }`}
              >
                {p}
              </Link>
            </li>
          ),
        )}
      </ul>

      <Step to={next} href={href} rel="next">
        <span className="max-[359px]:sr-only">Sau</span> ›
      </Step>
    </nav>
  );
}

function Step({
  to,
  href,
  rel,
  children,
}: {
  to: number | null;
  href: (p: number) => string;
  rel: "prev" | "next";
  children: React.ReactNode;
}) {
  const name = rel === "prev" ? "Trang trước" : "Trang sau";
  // Hết trang thì không render link (aria-disabled trên <a> vẫn bấm được bằng bàn phím)
  if (to === null) {
    return (
      <span className="btn-ghost h-10" aria-disabled="true" aria-label={name}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href(to)} rel={rel} className="btn-ghost h-10" aria-label={name}>
      {children}
    </Link>
  );
}

/** [1, null, 4, 5, 6, null, 20]: luôn có trang đầu, trang cuối và 2 trang mỗi bên trang hiện tại. */
export function pageWindow(page: number, total: number, around = 2): (number | null)[] {
  const out: (number | null)[] = [];
  let last = 0;
  for (let p = 1; p <= total; p++) {
    if (p === 1 || p === total || Math.abs(p - page) <= around) {
      // khoảng trống chỉ 1 trang thì hiện luôn số đó thay vì "…"
      if (p - last === 2) out.push(p - 1);
      else if (p - last > 2) out.push(null);
      out.push(p);
      last = p;
    }
  }
  return out;
}

/** Đọc số trang từ query (?trang=3), luôn nằm trong [1, totalPages]. */
export function parsePage(raw: unknown, totalPages = Number.POSITIVE_INFINITY) {
  const n = typeof raw === "string" ? Number.parseInt(raw, 10) : NaN;
  return Math.min(Math.max(1, Number.isFinite(n) ? n : 1), Math.max(1, totalPages));
}
