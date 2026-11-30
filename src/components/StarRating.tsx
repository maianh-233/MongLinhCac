"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { Star } from "lucide-react";
import { rateStory } from "@/app/rating-actions";
import { formatRating } from "@/lib/text";

type Props = {
  storyId: number;
  sum: number;
  count: number;
  /** Số sao mình đã chấm (0 = chưa chấm) */
  mine: number;
  loggedIn: boolean;
  /** Link đăng nhập kèm ?tiep= quay về trang truyện */
  loginHref: string;
  /** Hiện thêm ở cuối dòng điểm sao (ví dụ số bình luận) */
  children?: React.ReactNode;
};

const LABELS = ["", "Dở", "Tạm được", "Khá", "Hay", "Tuyệt phẩm"];

/** 5 ngôi sao trên trang truyện: rê chuột (hoặc phím mũi tên) để xem trước, bấm (Enter/Space) để chấm. */
export function StarRating({ storyId, sum: initSum, count: initCount, mine: initMine, loggedIn, loginHref, children }: Props) {
  const [stats, setStats] = useState({ sum: initSum, count: initCount, mine: initMine });
  const [hover, setHover] = useState(0);
  const [message, setMessage] = useState<{ text: string; login?: boolean; ok?: boolean } | null>(null);
  const [pending, startTransition] = useTransition();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const shown = hover || stats.mine;
  const avg = formatRating(stats.sum, stats.count);

  function rate(stars: number) {
    if (!loggedIn) {
      setMessage({ text: "Đăng nhập để đánh giá", login: true });
      return;
    }
    if (pending || stars === stats.mine) return;
    const before = stats;
    // Hiện ngay số sao vừa chọn, lỗi thì trả lại như cũ
    setStats((s) => ({ ...s, mine: stars }));
    setMessage(null);
    startTransition(async () => {
      const res = await rateStory(storyId, stars).catch(() => null);
      if (res?.ok) {
        setStats({ sum: res.sum, count: res.count, mine: res.mine });
        setMessage({ text: before.mine ? "Đã cập nhật đánh giá" : "Cảm ơn bạn đã đánh giá", ok: true });
      } else {
        setStats(before);
        setMessage({ text: res?.error ?? "Không gửi được, thử lại sau nhé", login: res?.needLogin });
      }
    });
  }

  // Mũi tên trái/phải (Home/End) di chuyển và xem trước, Enter/Space mới gửi:
  // giữ phím mũi tên không bắn liên tục yêu cầu lên server
  function onKeyDown(e: React.KeyboardEvent, i: number) {
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") next = Math.min(4, i + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = Math.max(0, i - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = 4;
    if (next < 0) return;
    e.preventDefault();
    buttons.current[next]?.focus();
    setHover(next + 1);
  }

  // Chỉ một ngôi sao nằm trong thứ tự Tab (sao đang chọn, chưa chọn thì sao đầu)
  const tabStop = Math.max(0, stats.mine - 1);

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div
          role="radiogroup"
          aria-label="Đánh giá truyện"
          aria-busy={pending}
          className="flex"
          onMouseLeave={() => setHover(0)}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHover(0)}
        >
          {[1, 2, 3, 4, 5].map((n, i) => (
            <button
              key={n}
              ref={(el) => {
                buttons.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={stats.mine === n}
              aria-label={`${n} sao – ${LABELS[n]}`}
              title={LABELS[n]}
              tabIndex={i === tabStop ? 0 : -1}
              onMouseEnter={() => setHover(n)}
              onClick={() => {
                setHover(0);
                rate(n);
              }}
              onKeyDown={(e) => onKeyDown(e, i)}
              className="rounded-sm p-0.5 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-son"
            >
              <Star
                size={26}
                strokeWidth={1.5}
                aria-hidden
                className={n <= shown ? "fill-gold text-gold-dark" : "fill-transparent text-gold/70"}
              />
            </button>
          ))}
        </div>
        <p className="text-sm text-ink-soft">
          {avg ? (
            <>
              <span className="font-semibold text-son-dark">{avg}</span> / 5 ({stats.count.toLocaleString("vi-VN")} lượt)
            </>
          ) : (
            "Chưa có đánh giá"
          )}
        </p>
        {children}
      </div>
      <p className="mt-1 min-h-5 text-sm" role="status" aria-live="polite">
        {hover ? (
          <span className="text-ink-soft">{LABELS[hover]}</span>
        ) : message ? (
          message.login ? (
            <Link href={loginHref} className="text-son underline underline-offset-2 hover:text-son-dark">
              {message.text}
            </Link>
          ) : (
            <span className={message.ok ? "text-jade" : "text-son"}>{message.text}</span>
          )
        ) : stats.mine ? (
          <span className="text-ink-soft">
            Bạn đã chấm {stats.mine} sao{pending ? "…" : ""}
          </span>
        ) : null}
      </p>
    </div>
  );
}
