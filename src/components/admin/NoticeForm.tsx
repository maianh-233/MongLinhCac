"use client";

import { useState } from "react";
import { Megaphone, Save } from "lucide-react";
import { saveNotice } from "@/app/admin/actions";
import { FormMessage, SubmitButton, useFormAction } from "./FormBits";

type Props = { settings: { noticeEnabled: boolean; noticeText: string; noticeUrl: string } };

const SAMPLES = [
  "Truyện mới ra chương mỗi tối 8h, nhớ ghé đọc nhé!",
  "Bấm link Shopee là cách ủng hộ web miễn phí nhất. Cảm ơn bạn!",
  "Có thể bật nghe audio ở mọi chương, rảnh tay vẫn nghe truyện được.",
];

export function NoticeForm({ settings }: Props) {
  const { state, onSubmit, pending } = useFormAction(saveNotice);
  const [text, setText] = useState(settings.noticeText);

  return (
    <form onSubmit={onSubmit} className="card space-y-5 p-5 sm:p-6">
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" name="noticeEnabled" defaultChecked={settings.noticeEnabled} className="peer sr-only" />
        <span
          aria-hidden
          className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-ink-soft/30 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-son peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-son/40"
        />
        <span>
          <span className="font-semibold">Hiện thông báo trên web</span>
          <span className="block text-sm text-ink-soft">
            Một dòng chữ chạy ngang trên cùng mọi trang độc giả. Độc giả bấm ✕ thì ẩn, khi bạn đổi nội dung mới thì hiện lại.
          </span>
        </span>
      </label>

      <div>
        <label className="label" htmlFor="noticeText">
          Nội dung
        </label>
        <input
          id="noticeText"
          name="noticeText"
          className="input"
          maxLength={300}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ví dụ: Truyện X ra chương mới mỗi tối 8h"
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {SAMPLES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setText(s)}
              className="rounded-sm border border-gold/60 bg-paper-3 px-2 py-0.5 text-xs text-ink-soft hover:border-son hover:text-son"
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="noticeUrl">
          Link khi bấm vào (không bắt buộc)
        </label>
        <input
          id="noticeUrl"
          name="noticeUrl"
          className="input"
          defaultValue={settings.noticeUrl}
          placeholder="/truyen/ten-truyen  hoặc  https://…"
        />
        <p className="mt-1 text-sm text-ink-soft">Link trong web (bắt đầu bằng /) mở ngay tại trang, link ngoài mở tab mới.</p>
      </div>

      {text.trim() && (
        <div>
          <p className="label">Xem trước</p>
          <div className="flex items-center gap-2 rounded-sm border border-gold-dark/40 bg-gradient-to-r from-gold-light via-[#f3e2b3] to-gold-light px-3 py-1.5 text-sm font-medium text-son-deep">
            <Megaphone size={16} className="shrink-0 text-son" aria-hidden />
            <span className="truncate">{text}</span>
          </div>
        </div>
      )}

      <FormMessage state={state} />
      <SubmitButton pending={pending}>
        <Save size={17} /> Lưu thông báo
      </SubmitButton>
    </form>
  );
}
