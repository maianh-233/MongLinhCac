"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { MessageCircle, Reply, Trash2 } from "lucide-react";
import { deleteComment, loadMoreComments, postComment } from "@/app/comment-actions";
import type { CommentItem, CommentPage, CommentReply } from "@/lib/comments";

const MAX = 1000;

type Props = {
  storyId: number;
  chapterId: number | null;
  initial: CommentPage;
  user: { name: string } | null;
  loginHref: string;
};

export function CommentThread({ storyId, chapterId, initial, user, loginHref }: Props) {
  // Trang truyện có hiện số bình luận nên cần render lại; trang chương thì không
  // (render lại sẽ bốc ngẫu nhiên link Shopee khác cho cổng mở khóa).
  const refreshPage = chapterId === null;
  const router = useRouter();
  const [items, setItems] = useState(initial.items);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [loading, startLoading] = useTransition();
  const [loadError, setLoadError] = useState(false);
  const now = useNow();

  function loadMore() {
    if (!cursor) return;
    setLoadError(false);
    startLoading(async () => {
      const page = await loadMoreComments({ storyId, chapterId, cursor }).catch(() => null);
      if (!page) return setLoadError(true);
      // bình luận vừa đăng có thể đã nằm sẵn trong danh sách, bỏ trùng
      setItems((cur) => {
        const seen = new Set(cur.map((c) => c.id));
        return [...cur, ...page.items.filter((c) => !seen.has(c.id))];
      });
      setCursor(page.nextCursor);
    });
  }

  function onPosted(c: CommentReply, parentId: number | null) {
    if (parentId === null) setItems((cur) => [{ ...c, replies: [] }, ...cur]);
    else setItems((cur) => cur.map((p) => (p.id === parentId ? { ...p, replies: [...p.replies, c] } : p)));
    setReplyTo(null);
    if (refreshPage) router.refresh(); // cập nhật số bình luận cạnh điểm sao
  }

  async function onDelete(id: number, parentId: number | null) {
    if (!confirm("Xóa bình luận này?")) return;
    const res = await deleteComment(id).catch(() => null);
    if (!res?.ok) return alert(res?.error ?? "Không xóa được, thử lại sau nhé.");
    setItems((cur) =>
      parentId !== null
        ? cur.map((p) => (p.id === parentId ? { ...p, replies: p.replies.filter((r) => r.id !== id) } : p))
        : cur.flatMap((p) => {
            if (p.id !== id) return [p];
            // còn câu trả lời thì giữ chỗ "Bình luận đã bị xóa"
            return p.replies.length ? [{ ...p, content: null, name: "", mine: false }] : [];
          }),
    );
    if (refreshPage) router.refresh();
  }

  return (
    <div>
      {user ? (
        <CommentForm storyId={storyId} chapterId={chapterId} parentId={null} userName={user.name} onPosted={onPosted} loginHref={loginHref} />
      ) : (
        <p className="frame px-4 py-5 text-center text-ink-soft">
          <Link href={loginHref} className="font-semibold text-son underline underline-offset-2 hover:text-son-dark">
            Đăng nhập để bình luận
          </Link>
        </p>
      )}

      {items.length === 0 ? (
        <p className="py-8 text-center text-ink-soft">
          <MessageCircle size={20} className="mx-auto mb-2 text-gold-dark" aria-hidden />
          Chưa có bình luận nào. Hãy là người đầu tiên!
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-gold/30 border-y border-gold/30">
          {items.map((c) => (
            <li key={c.id} className="py-4">
              <CommentBody
                c={c}
                now={now}
                onDelete={() => onDelete(c.id, null)}
                onReply={user && c.content !== null ? () => setReplyTo(replyTo === c.id ? null : c.id) : undefined}
                replying={replyTo === c.id}
              />
              {(c.replies.length > 0 || replyTo === c.id) && (
                <div className="ml-4 mt-3 space-y-3 border-l-2 border-gold/40 pl-4 sm:ml-8">
                  {c.replies.map((r) => (
                    <CommentBody key={r.id} c={r} now={now} small onDelete={() => onDelete(r.id, c.id)} />
                  ))}
                  {replyTo === c.id && user && (
                    <CommentForm
                      storyId={storyId}
                      chapterId={chapterId}
                      parentId={c.id}
                      replyName={c.name}
                      userName={user.name}
                      onPosted={onPosted}
                      onCancel={() => setReplyTo(null)}
                      loginHref={loginHref}
                    />
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {cursor && (
        <div className="mt-5 text-center">
          <button type="button" onClick={loadMore} disabled={loading} className="btn-ghost">
            {loading ? "Đang tải…" : "Xem thêm bình luận"}
          </button>
          {loadError && <p className="mt-2 text-sm text-son">Không tải được, bấm lại thử nhé.</p>}
        </div>
      )}
    </div>
  );
}

function CommentBody(props: {
  c: CommentReply | CommentItem;
  now: number;
  small?: boolean;
  replying?: boolean;
  onReply?: () => void;
  onDelete: () => void;
}) {
  const { c, now, small } = props;
  if (c.content === null) {
    return (
      <p className="text-sm italic text-ink-soft">
        {"removed" in c && c.removed ? "Bình luận đã bị gỡ do vi phạm tiêu chuẩn cộng đồng" : "Bình luận đã bị xóa"}
      </p>
    );
  }
  return (
    <article>
      <header className="flex flex-wrap items-baseline gap-x-2 text-sm">
        <span className={`font-semibold ${c.mine ? "text-son" : "text-son-dark"}`}>{c.name}</span>
        <time dateTime={c.createdAt} title={fullTime(c.createdAt)} className="text-xs text-ink-soft" suppressHydrationWarning>
          {timeAgo(c.createdAt, now)}
        </time>
      </header>
      {/* Chữ thường (React tự escape), giữ xuống dòng, không tự biến link thành link bấm được */}
      <p className={`mt-1 whitespace-pre-line break-words font-serif leading-relaxed ${small ? "text-[15px]" : ""}`}>{c.content}</p>
      <div className="mt-1.5 flex gap-4 text-xs text-ink-soft">
        {props.onReply && (
          <button type="button" onClick={props.onReply} aria-expanded={props.replying} className="flex items-center gap-1 hover:text-son">
            <Reply size={13} aria-hidden /> {props.replying ? "Đóng" : "Trả lời"}
          </button>
        )}
        {c.mine && (
          <button type="button" onClick={props.onDelete} className="flex items-center gap-1 hover:text-son">
            <Trash2 size={13} aria-hidden /> Xóa
          </button>
        )}
      </div>
    </article>
  );
}

function CommentForm(props: {
  storyId: number;
  chapterId: number | null;
  parentId: number | null;
  replyName?: string;
  userName: string;
  loginHref: string;
  onPosted: (c: CommentReply, parentId: number | null) => void;
  onCancel?: () => void;
}) {
  const { parentId } = props;
  const [text, setText] = useState("");
  const [error, setError] = useState<{ text: string; login?: boolean } | null>(null);
  const [pending, startTransition] = useTransition();
  const area = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const length = [...text].length;

  useEffect(() => {
    if (parentId !== null) area.current?.focus();
  }, [parentId]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const res = await postComment({ storyId: props.storyId, chapterId: props.chapterId, parentId, content: text }).catch(() => null);
      if (res?.ok) {
        setText("");
        props.onPosted(res.comment, parentId);
      } else {
        setError({ text: res?.error ?? "Không gửi được, thử lại sau nhé.", login: res?.needLogin });
      }
    });
  }

  return (
    <form onSubmit={submit} className={parentId === null ? "frame p-4" : ""}>
      <label htmlFor={id} className={parentId === null ? "mb-2 block text-sm text-ink-soft" : "sr-only"}>
        {parentId === null ? (
          <>
            Bình luận với tên <strong className="text-son-dark">{props.userName}</strong>
          </>
        ) : (
          `Trả lời ${props.replyName}`
        )}
      </label>
      <textarea
        ref={area}
        id={id}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submit(e);
          if (e.key === "Escape" && props.onCancel) props.onCancel();
        }}
        rows={parentId === null ? 3 : 2}
        maxLength={MAX * 2}
        placeholder={parentId === null ? "Cảm nghĩ của bạn về truyện…" : `Trả lời ${props.replyName}…`}
        className="input min-h-16 resize-y font-serif"
        aria-invalid={length > MAX || undefined}
        aria-describedby={`${id}-count`}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span id={`${id}-count`} className={`text-xs tabular-nums ${length > MAX ? "font-semibold text-son" : "text-ink-soft"}`}>
          {length}/{MAX}
        </span>
        <div className="flex gap-2">
          {props.onCancel && (
            <button type="button" onClick={props.onCancel} className="btn-ghost !py-1.5 text-sm">
              Hủy
            </button>
          )}
          <button type="submit" disabled={pending || !text.trim() || length > MAX} className="btn-son !py-1.5 text-sm">
            {pending ? "Đang gửi…" : parentId === null ? "Gửi bình luận" : "Trả lời"}
          </button>
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-son">
          {error.login ? (
            <Link href={props.loginHref} className="underline underline-offset-2">
              {error.text}
            </Link>
          ) : (
            error.text
          )}
        </p>
      )}
    </form>
  );
}

/** Thời điểm hiện tại, tự cập nhật mỗi phút để "5 phút trước" không bị đứng yên. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

const fullFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "medium", timeStyle: "short" });
const dateFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "medium" });

function fullTime(iso: string) {
  return fullFmt.format(new Date(iso));
}

function timeAgo(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "vừa xong";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} ngày trước`;
  return dateFmt.format(new Date(iso));
}
