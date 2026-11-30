"use client";

import { useRef, useState } from "react";

const LEN = 6;

/** 6 ô nhập mã, tự nhảy ô, dán được cả dãy số. Giá trị gửi đi qua input ẩn `name`. */
export function OtpInput({ name = "code", autoFocus = true }: { name?: string; autoFocus?: boolean }) {
  const [digits, setDigits] = useState<string[]>(Array(LEN).fill(""));
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const fill = (start: number, text: string) => {
    const chars = text.replace(/\D/g, "").slice(0, LEN - start).split("");
    if (!chars.length) return;
    setDigits((d) => {
      const next = [...d];
      chars.forEach((c, i) => (next[start + i] = c));
      return next;
    });
    refs.current[Math.min(start + chars.length, LEN - 1)]?.focus();
  };

  return (
    <fieldset>
      <legend className="label">Mã xác minh (6 số)</legend>
      <div className="flex justify-between gap-2">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            value={d}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            aria-label={`Số thứ ${i + 1}`}
            autoFocus={autoFocus && i === 0}
            maxLength={LEN}
            className="input h-12 w-full max-w-12 p-0 text-center font-serif text-xl font-bold tabular-nums"
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "");
              if (v.length > 1) return fill(i, v); // tự điền mã từ SMS/email hoặc dán
              setDigits((all) => all.map((x, j) => (j === i ? v : x)));
              if (v && i < LEN - 1) refs.current[i + 1]?.focus();
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !d && i > 0) refs.current[i - 1]?.focus();
              if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
              if (e.key === "ArrowRight" && i < LEN - 1) refs.current[i + 1]?.focus();
            }}
            onPaste={(e) => {
              e.preventDefault();
              fill(i, e.clipboardData.getData("text"));
            }}
            onFocus={(e) => e.target.select()}
          />
        ))}
      </div>
      <input type="hidden" name={name} value={digits.join("")} />
    </fieldset>
  );
}
