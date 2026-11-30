"use client";

import { useId, useRef, useState } from "react";
import { Check, Flag, X } from "lucide-react";
import { storageKeys, useStorage, writeStorage } from "@/hooks/useStorage";
import { REPORT_NOTE_MAX, REPORT_REASONS, type ReportReasonKey } from "@/lib/reports";

/** Nút "Báo lỗi chương" nhỏ ở cuối chương, mở hộp thoại chọn lý do + ghi chú. */
export function ReportButton({ chapterId, chapterLabel }: { chapterId: number; chapterLabel: string }) {
  const reported = useStorage(storageKeys.reported(chapterId));
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<ReportReasonKey | "">("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const id = useId();

  const open = () => {
    setError("");
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) return setError("Chọn lý do giúp mình nhé.");
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chapterId, reason, note }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || "Không gửi được, thử lại sau nhé.");
      writeStorage(storageKeys.reported(chapterId), new Date().toISOString());
      close();
      setReason("");
      setNote("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không gửi được, thử lại sau nhé.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {reported ? (
        <p className="flex items-center justify-center gap-1.5 text-sm text-jade" role="status">
          <Check size={15} aria-hidden /> Đã báo lỗi, cảm ơn bạn
        </p>
      ) : (
        <button
          type="button"
          onClick={open}
          // chờ đọc xong localStorage mới cho bấm, tránh nút nhảy chữ
          disabled={reported === undefined}
          className="mx-auto flex min-h-10 items-center gap-1.5 px-3 text-sm text-ink-soft underline-offset-2 hover:text-son hover:underline disabled:invisible"
        >
          <Flag size={14} aria-hidden /> Báo lỗi chương
        </button>
      )}

      <dialog
        ref={dialog}
        aria-labelledby={`${id}-title`}
        onClick={(e) => e.target === e.currentTarget && close()} // bấm ra ngoài thì đóng
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-sm border border-gold bg-paper p-0 text-ink shadow-2xl backdrop:bg-ink/50"
      >
        <form onSubmit={submit} className="p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <h2 id={`${id}-title`} className="font-serif text-lg font-bold text-son-dark">
              Báo lỗi {chapterLabel}
            </h2>
            <button type="button" onClick={close} className="icon-btn -mr-2 -mt-1" aria-label="Đóng">
              <X size={18} />
            </button>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Lỗi gì vậy bạn?</legend>
            <div className="grid gap-1.5">
              {(Object.keys(REPORT_REASONS) as ReportReasonKey[]).map((k) => (
                <label
                  key={k}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-sm border px-3 py-2 text-sm ${
                    reason === k ? "border-son bg-son/5" : "border-gold/50 hover:border-son/60"
                  }`}
                >
                  <input
                    type="radio"
                    name="reason"
                    value={k}
                    checked={reason === k}
                    onChange={() => setReason(k)}
                    className="accent-son"
                  />
                  {REPORT_REASONS[k]}
                </label>
              ))}
            </div>
          </fieldset>

          <label htmlFor={`${id}-note`} className="mb-1 mt-4 block text-sm font-semibold">
            Ghi chú <span className="font-normal text-ink-soft">(không bắt buộc)</span>
          </label>
          <textarea
            id={`${id}-note`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={REPORT_NOTE_MAX}
            rows={3}
            placeholder="Ví dụ: đoạn giữa chương bị lặp lại"
            className="input resize-y"
          />
          <p className="mt-1 text-right text-xs text-ink-soft tabular-nums">
            {note.length}/{REPORT_NOTE_MAX}
          </p>

          {error && (
            <p role="alert" className="mt-2 text-sm text-son">
              {error}
            </p>
          )}

          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={close} className="btn-ghost">
              Hủy
            </button>
            <button type="submit" disabled={sending} className="btn-son">
              {sending ? "Đang gửi…" : "Gửi báo lỗi"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
