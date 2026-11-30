"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { chapterPath, slugify } from "@/lib/text";
import type { TocItem } from "@/app/api/truyen/[slug]/muc-luc/route";

// Giữ mục lục đã tải trong bộ nhớ: chuyển sang chương khác của cùng truyện không phải tải lại
const tocCache = new Map<string, Promise<TocItem[]>>();

function loadToc(slug: string) {
  let p = tocCache.get(slug);
  if (!p) {
    p = fetch(`/api/truyen/${encodeURIComponent(slug)}/muc-luc`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<{ chapters: TocItem[] }>;
      })
      .then((d) => d.chapters);
    // lỗi thì bỏ khỏi cache để lần mở sau thử lại
    p.catch(() => tocCache.delete(slug));
    tocCache.set(slug, p);
  }
  return p;
}

type Props = {
  storySlug: string;
  storyTitle: string;
  current: number;
  open: boolean;
  onClose: () => void;
};

/** Ngăn kéo mục lục trong trang đọc: chỉ tải danh sách chương khi mở lần đầu. */
export function TocDrawer({ storySlug, storyTitle, current, open, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const router = useRouter();
  const [items, setItems] = useState<TocItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");

  // Mở/đóng <dialog> theo prop `open`
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      document.documentElement.style.overflow = "hidden";
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  // Tải mục lục khi mở lần đầu (hoặc thử lại sau khi lỗi)
  useEffect(() => {
    if (!open || items || failed) return;
    let alive = true;
    loadToc(storySlug).then(
      (list) => alive && setItems(list),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [open, items, failed, storySlug]);

  const q = query.trim();
  const isNumber = /^\d+$/.test(q);
  const filtered = useMemo(() => {
    if (!items || !q) return items;
    if (isNumber) return items.filter((c) => String(c.n).startsWith(q));
    const key = slugify(q);
    return items.filter((c) => slugify(`chuong ${c.n} ${c.t}`).includes(key));
  }, [items, q, isNumber]);

  // Mở ra thì cuộn tới chương đang đọc
  useEffect(() => {
    if (!open || !items || q) return;
    listRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "center" });
  }, [open, items, q]);

  const close = () => onClose();

  const jump = (e: React.FormEvent) => {
    e.preventDefault();
    if (!filtered?.length) return;
    // gõ số: ưu tiên đúng số chương đó, không có thì lấy kết quả đầu tiên
    const target = (isNumber && filtered.find((c) => String(c.n) === q)) || filtered[0];
    close();
    router.push(chapterPath(storySlug, target.n));
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="toc-title"
      className="toc-drawer"
      onClose={() => {
        document.documentElement.style.overflow = "";
        setQuery("");
        onClose();
      }}
      // bấm vào vùng tối bên ngoài thì đóng
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="flex h-full flex-col">
        <header className="flex items-start gap-3 border-b border-gold/40 px-4 pb-3 pt-4">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs tracking-widest text-gold-dark">{storyTitle}</p>
            <h2 id="toc-title" className="font-serif text-xl font-bold text-son">
              Mục lục
              {items && <span className="ml-2 text-sm font-normal text-ink-soft">({items.length} chương)</span>}
            </h2>
          </div>
          <button type="button" className="icon-btn text-ink-soft hover:text-son" onClick={close} aria-label="Đóng mục lục">
            ✕
          </button>
        </header>

        <form onSubmit={jump} className="border-b border-gold/30 px-4 py-3" role="search">
          <label htmlFor="toc-search" className="sr-only">
            Tìm chương theo số hoặc tên
          </label>
          <input
            id="toc-search"
            type="search"
            inputMode="search"
            autoComplete="off"
            placeholder="Số chương hoặc tên chương…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-sm border border-gold/60 bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-soft/70 focus:border-son focus:outline-none"
          />
          {isNumber && filtered && filtered.length > 0 && (
            <p className="mt-1.5 text-xs text-ink-soft">Nhấn Enter để tới chương {filtered.find((c) => String(c.n) === q)?.n ?? filtered[0].n}</p>
          )}
        </form>

        <div className="flex-1 overflow-y-auto overscroll-contain">
          {failed ? (
            <div className="p-6 text-center text-sm text-ink-soft">
              <p>Không tải được mục lục.</p>
              <button type="button" className="btn-ghost mt-3" onClick={() => setFailed(false)}>
                Thử lại
              </button>
            </div>
          ) : !filtered ? (
            <p className="p-6 text-center text-sm text-ink-soft" role="status">
              Đang tải mục lục…
            </p>
          ) : filtered.length === 0 ? (
            <p className="p-6 text-center text-sm text-ink-soft">Không có chương nào khớp “{q}”.</p>
          ) : (
            <ol ref={listRef} className="py-1">
              {filtered.map((c) => {
                const isCurrent = c.n === current;
                return (
                  <li key={c.n}>
                    <Link
                      href={chapterPath(storySlug, c.n)}
                      prefetch={false}
                      onClick={close}
                      aria-current={isCurrent ? "page" : undefined}
                      className={`flex gap-3 px-4 py-2.5 text-sm hover:bg-gold/15 ${
                        isCurrent ? "border-l-4 border-son bg-son/10 pl-3 font-semibold text-son" : "text-ink"
                      }`}
                    >
                      <span className="w-14 shrink-0 tabular-nums text-ink-soft">Ch. {c.n}</span>
                      <span className="line-clamp-2">{c.t || `Chương ${c.n}`}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </dialog>
  );
}
