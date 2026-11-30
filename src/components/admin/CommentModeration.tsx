"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Lock, LockOpen, RotateCcw, ShieldAlert, Trash2, X } from "lucide-react";
import { removeComments, restoreComment, toggleCommentHidden, toggleUserLock } from "@/app/admin/actions";
import { COMMENT_REMOVE_REASONS, type CommentRemoveReason } from "@/lib/comment-reasons";
import { FormMessage, SubmitButton, useFormAction } from "./FormBits";

export type ModerationComment = {
  id: number;
  content: string;
  time: string;
  isReply: boolean;
  hidden: boolean;
  deletedByUser: boolean;
  /** mã lý do khi admin đã xóa, null = chưa xóa */
  removedReason: CommentRemoveReason | null;
  storyTitle: string;
  place: string;
  /** link xem bình luận trên web */
  url: string;
  /** link lọc theo truyện / người viết (giữ bộ lọc hiện tại) */
  storyFilterHref: string;
  userFilterHref: string;
  user: { id: number; name: string; email: string; locked: boolean };
};

/**
 * Danh sách bình luận cho admin: ẩn/hiện, khóa người viết, xóa mềm (một hoặc nhiều cái) vì vi phạm, khôi phục.
 * Xóa mềm: độc giả không thấy nữa, nhưng nội dung vẫn giữ để khôi phục được.
 */
export function CommentModeration({ comments }: { comments: ModerationComment[] }) {
  const [picked, setSelected] = useState<Set<number>>(new Set());
  /** id đang chờ xác nhận xóa (mở hộp thoại), null = đóng */
  const [pendingIds, setPendingIds] = useState<number[] | null>(null);

  const removable = comments.filter((c) => !c.removedReason).map((c) => c.id);
  // Danh sách đổi (sang trang, lọc, vừa xóa xong) thì chỉ tính các id còn chọn được
  const selected = new Set(removable.filter((id) => picked.has(id)));

  const allChecked = removable.length > 0 && removable.every((id) => selected.has(id));
  const toggle = (id: number) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  return (
    <>
      {removable.length > 0 && (
        <label className="mb-3 inline-flex min-h-10 cursor-pointer items-center gap-2.5 text-sm text-ink-soft">
          <input
            type="checkbox"
            className="h-5 w-5 accent-son"
            checked={allChecked}
            onChange={() => setSelected(allChecked ? new Set() : new Set(removable))}
          />
          Chọn tất cả bình luận trong trang này
        </label>
      )}

      <ul className={`space-y-3 ${selected.size > 0 ? "pb-24" : ""}`}>
        {comments.map((c) => {
          const removed = c.removedReason !== null;
          const checked = selected.has(c.id);
          return (
            <li
              key={c.id}
              className={`card p-4 transition-shadow ${checked ? "ring-2 ring-son/60" : ""} ${
                c.hidden || c.deletedByUser || removed ? "opacity-75" : ""
              }`}
            >
              <div className="flex items-start gap-3">
                {!removed && (
                  <input
                    type="checkbox"
                    className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-son"
                    checked={checked}
                    onChange={() => toggle(c.id)}
                    aria-label={`Chọn bình luận của ${c.user.name}`}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 text-sm">
                      <Link href={c.userFilterHref} className="font-semibold text-ink hover:text-son">
                        {c.user.name}
                      </Link>
                      <span className="break-all text-ink-soft"> · {c.user.email}</span>
                      {c.user.locked && (
                        <span className="ml-2 rounded-sm bg-son px-1.5 py-0.5 text-[11px] font-semibold text-gold-light">Đã khóa</span>
                      )}
                      <p className="text-xs text-ink-soft">
                        {c.time} ·{" "}
                        <Link href={c.storyFilterHref} className="hover:text-son">
                          {c.storyTitle}
                        </Link>{" "}
                        ·{" "}
                        <a href={c.url} target="_blank" rel="noreferrer" className="hover:text-son">
                          {c.place} ↗
                        </a>
                        {c.isReply && " · câu trả lời"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {removed && (
                        <span className="inline-flex items-center gap-1 rounded-sm bg-son px-2 py-0.5 text-xs font-semibold text-gold-light">
                          <ShieldAlert size={12} /> Đã xóa: {COMMENT_REMOVE_REASONS[c.removedReason!]}
                        </span>
                      )}
                      {c.hidden && <span className="rounded-sm bg-son/15 px-2 py-0.5 text-xs font-semibold text-son">Đã ẩn</span>}
                      {c.deletedByUser && (
                        <span className="rounded-sm bg-ink-soft/15 px-2 py-0.5 text-xs font-semibold text-ink-soft">Người viết đã xóa</span>
                      )}
                    </div>
                  </div>
                  <p className={`mt-2 whitespace-pre-line break-words font-serif text-[15px] leading-relaxed ${removed ? "line-through decoration-son/50" : ""}`}>
                    {c.content}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap justify-end gap-2">
                {removed ? (
                  <form action={restoreComment}>
                    <input type="hidden" name="id" value={c.id} />
                    <button className="btn-ghost !px-3 !py-1.5 text-xs" title="Khôi phục bình luận bị xóa nhầm">
                      <RotateCcw size={14} /> Khôi phục
                    </button>
                  </form>
                ) : (
                  <>
                    <form action={toggleCommentHidden}>
                      <input type="hidden" name="id" value={c.id} />
                      <button className="btn-ghost !px-3 !py-1.5 text-xs">
                        {c.hidden ? (
                          <>
                            <Eye size={14} /> Hiện lại
                          </>
                        ) : (
                          <>
                            <EyeOff size={14} /> Ẩn
                          </>
                        )}
                      </button>
                    </form>
                    <button
                      type="button"
                      className="btn-ghost !border-son/60 !px-3 !py-1.5 text-xs !text-son"
                      onClick={() => setPendingIds([c.id])}
                      title="Xóa bình luận vi phạm tiêu chuẩn"
                    >
                      <Trash2 size={14} /> Xóa
                    </button>
                  </>
                )}
                <form action={toggleUserLock}>
                  <input type="hidden" name="id" value={c.user.id} />
                  <button
                    className={`btn-ghost !px-3 !py-1.5 text-xs ${c.user.locked ? "" : "!text-son"}`}
                    title={c.user.locked ? "Mở khóa người viết" : "Khóa người viết: không bình luận, chấm sao được và bị đăng xuất"}
                  >
                    {c.user.locked ? (
                      <>
                        <LockOpen size={14} /> Mở khóa người viết
                      </>
                    ) : (
                      <>
                        <Lock size={14} /> Khóa người viết
                      </>
                    )}
                  </button>
                </form>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Thanh xóa hàng loạt: dính đáy màn hình khi đã chọn, dễ bấm trên điện thoại */}
      {selected.size > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gold/60 bg-paper/95 px-4 py-3 shadow-[0_-8px_24px_-12px_rgba(74,9,12,0.35)] backdrop-blur md:left-64">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <p className="text-sm">
              Đã chọn <strong>{selected.size}</strong> bình luận
            </p>
            <div className="flex gap-2">
              <button type="button" className="btn-ghost !px-3" onClick={() => setSelected(new Set())}>
                <X size={16} /> Bỏ chọn
              </button>
              <button type="button" className="btn-son !px-3" onClick={() => setPendingIds([...selected])}>
                <Trash2 size={16} /> Xóa {selected.size} bình luận
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingIds && (
        <RemoveDialog
          ids={pendingIds}
          onClose={() => setPendingIds(null)}
          onDone={() => {
            setSelected(new Set());
            setPendingIds(null);
          }}
        />
      )}
    </>
  );
}

/** Hộp thoại chọn lý do vi phạm rồi xác nhận xóa. */
function RemoveDialog({ ids, onClose, onDone }: { ids: number[]; onClose: () => void; onDone: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { state, onSubmit, pending } = useFormAction(removeComments);

  useEffect(() => {
    ref.current?.showModal();
  }, []);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="remove-title"
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl border border-gold bg-paper p-0 text-ink shadow-2xl backdrop:bg-ink/50"
    >
      <form onSubmit={onSubmit} className="space-y-4 p-5">
        {ids.map((id) => (
          <input key={id} type="hidden" name="ids" value={id} />
        ))}
        <div>
          <h2 id="remove-title" className="flex items-center gap-2 font-serif text-lg font-bold text-son-dark">
            <ShieldAlert size={18} /> Xóa {ids.length > 1 ? `${ids.length} bình luận` : "bình luận"} vi phạm
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            Độc giả sẽ không thấy nữa. Nếu đã có người trả lời, chỗ đó hiện “Bình luận đã bị gỡ do vi phạm tiêu chuẩn cộng đồng”.
            Bạn vẫn khôi phục lại được.
          </p>
        </div>

        <fieldset className="space-y-1">
          <legend className="label">Lý do vi phạm</legend>
          {(Object.entries(COMMENT_REMOVE_REASONS) as [CommentRemoveReason, string][]).map(([key, label], i) => (
            <label key={key} className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-sm px-2 text-sm hover:bg-paper-3">
              <input type="radio" name="reason" value={key} defaultChecked={i === 0} className="h-4 w-4 accent-son" />
              {label}
            </label>
          ))}
        </fieldset>

        <FormMessage state={state?.error ? state : undefined} />

        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => ref.current?.close()}>
            Hủy
          </button>
          <SubmitButton pending={pending}>
            <Trash2 size={16} /> Xóa
          </SubmitButton>
        </div>
      </form>
    </dialog>
  );
}
