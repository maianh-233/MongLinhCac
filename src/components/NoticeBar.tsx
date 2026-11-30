"use client";

import { Megaphone, X } from "lucide-react";
import { useStorage, writeStorage, storageKeys } from "@/hooks/useStorage";

/**
 * Thông báo chạy chữ trên đầu trang. Độc giả bấm X thì ẩn,
 * admin đổi nội dung khác thì hiện lại.
 */
export function NoticeBar({ text, url }: { text: string; url: string }) {
  const hidden = useStorage(storageKeys.noticeHidden);
  if (hidden === text) return null;

  // tốc độ chạy đều nhau dù câu dài hay ngắn
  const duration = `${Math.max(14, text.length * 0.28)}s`;
  const external = /^https?:\/\//.test(url);
  const item = (
    <span className="flex shrink-0 items-center gap-10 pr-10">
      <span>{text}</span>
      <span aria-hidden className="text-son/50">
        ❖
      </span>
    </span>
  );
  const track = (
    <span className="notice-track flex w-max" style={{ animationDuration: duration }}>
      {item}
      <span aria-hidden className="flex">
        {item}
      </span>
    </span>
  );

  return (
    <div className="relative z-10 flex items-center gap-2 border-b border-gold-dark/40 bg-gradient-to-r from-gold-light via-[#f3e2b3] to-gold-light px-3 py-1.5 text-sm font-medium text-son-deep">
      <Megaphone size={16} className="shrink-0 text-son" aria-hidden />
      <span className="sr-only">Thông báo: </span>
      <div className="notice-viewport min-w-0 flex-1 overflow-hidden">
        {url ? (
          <a
            href={url}
            target={external ? "_blank" : undefined}
            rel={external ? "noopener" : undefined}
            className="block hover:underline"
          >
            {track}
          </a>
        ) : (
          track
        )}
      </div>
      <button
        type="button"
        onClick={() => writeStorage(storageKeys.noticeHidden, text)}
        className="grid h-6 w-6 shrink-0 place-items-center rounded-sm text-son-dark/70 hover:bg-son/10 hover:text-son"
        aria-label="Ẩn thông báo"
        title="Ẩn thông báo"
      >
        <X size={15} />
      </button>
    </div>
  );
}
