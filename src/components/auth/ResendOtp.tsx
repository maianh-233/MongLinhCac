"use client";

import { useEffect, useState } from "react";
import { resendOtp } from "@/app/reader-actions";
import { FormMessage, useFormAction } from "@/components/admin/FormBits";

/** Nút "Gửi lại mã" có đếm ngược. `initialWait` = số giây còn phải chờ khi mở trang. */
export function ResendOtp({ purpose, initialWait }: { purpose: "VERIFY" | "RESET"; initialWait: number }) {
  const { state, onSubmit, pending } = useFormAction(resendOtp);
  const [left, setLeft] = useState(initialWait);

  // gửi xong (hoặc bị báo phải chờ) thì đặt lại đồng hồ
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state?.retryAfter) setLeft(state.retryAfter);
  }

  const counting = left > 0;
  useEffect(() => {
    if (!counting) return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [counting]);

  return (
    <form onSubmit={onSubmit} className="space-y-3 text-center text-sm">
      <input type="hidden" name="purpose" value={purpose} />
      <FormMessage state={state} />
      <p className="text-ink-soft">
        Không nhận được mã?{" "}
        <button
          type="submit"
          disabled={pending || counting}
          className="font-semibold text-son underline underline-offset-4 disabled:cursor-not-allowed disabled:text-ink-soft disabled:no-underline"
        >
          {pending ? "Đang gửi…" : counting ? `Gửi lại mã (${left}s)` : "Gửi lại mã"}
        </button>
      </p>
    </form>
  );
}
