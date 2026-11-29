"use client";

import Link from "next/link";
import { Seal } from "../Seal";

type Props = {
  url: string;
  chapterLabel: string;
  onUnlock: () => void;
};

/** Hộp thoại mời bấm link Shopee để mở khóa đúng một chương. */
export function ShopeeGate({ url, chapterLabel, onUnlock }: Props) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-son-deep/45 p-4 backdrop-blur-[2px] sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gate-title"
    >
      <div className="frame animate-rise w-full max-w-md px-6 pb-6 pt-8 text-center">
        <div className="flex justify-center">
          <Seal size={56} char="閱" />
        </div>
        <h2 id="gate-title" className="mt-4 font-serif text-2xl font-bold text-son-dark">
          Mở khóa {chapterLabel}
        </h2>
        <p className="mt-3 leading-relaxed text-ink-soft">
          Mộng Linh Các miễn phí cho mọi người nhờ link tiếp thị Shopee. Bấm nút bên dưới, Shopee sẽ mở ở{" "}
          <strong className="text-ink">tab mới</strong>. Quay lại đây là bạn <strong className="text-ink">đọc chữ</strong>{" "}
          hoặc <strong className="text-ink">nghe audio</strong> chương này được ngay.
        </p>
        <p className="mt-2 text-sm text-ink-soft/80">Bạn không cần mua gì cả.</p>

        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          onClick={onUnlock}
          className="btn-son mt-6 w-full py-3 text-lg"
        >
          Ủng hộ & đọc tiếp
        </a>

        <Link href="/gioi-thieu" className="mt-4 inline-block text-sm text-son underline decoration-gold underline-offset-4">
          Vì sao lại có bước này?
        </Link>
      </div>
    </div>
  );
}
