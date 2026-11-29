"use client";

import { Save } from "lucide-react";
import { saveSettings } from "@/app/admin/actions";
import { FormMessage, SubmitButton, useFormAction } from "./FormBits";

type Props = { settings: { gateEnabled: boolean; freeChapters: number; unlockHours: number } };

export function SettingsForm({ settings }: Props) {
  const { state, onSubmit, pending } = useFormAction(saveSettings);
  return (
    <form onSubmit={onSubmit} className="card space-y-6 p-5 sm:p-6">
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" name="gateEnabled" defaultChecked={settings.gateEnabled} className="peer sr-only" />
        <span
          aria-hidden
          className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-ink-soft/30 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-son peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-son/40"
        />
        <span>
          <span className="font-semibold">Bật cổng link Shopee</span>
          <span className="block text-sm text-ink-soft">
            Khi bật, độc giả phải bấm link Shopee trước khi đọc/nghe mỗi chương. Tắt đi thì đọc tự do.
          </span>
        </span>
      </label>

      <div>
        <label className="label" htmlFor="freeChapters">
          Số chương đầu không cần bấm link
        </label>
        <input
          id="freeChapters"
          name="freeChapters"
          type="number"
          min={0}
          className="input max-w-40"
          defaultValue={settings.freeChapters}
        />
        <p className="mt-1 text-sm text-ink-soft">
          Ví dụ đặt 2: chương 1 và 2 của mọi truyện đọc thẳng, từ chương 3 mới hiện hộp thoại. Đặt 0: chương nào cũng hiện.
        </p>
      </div>

      <div>
        <label className="label" htmlFor="unlockHours">
          Giữ mở khóa trong (giờ)
        </label>
        <input
          id="unlockHours"
          name="unlockHours"
          type="number"
          min={1}
          className="input max-w-40"
          defaultValue={settings.unlockHours}
        />
        <p className="mt-1 text-sm text-ink-soft">
          Bấm link xong, quay lại đúng chương đó trong khoảng thời gian này thì không phải bấm lại.
        </p>
      </div>

      <FormMessage state={state} />
      <SubmitButton pending={pending}>
        <Save size={17} /> Lưu cài đặt
      </SubmitButton>
    </form>
  );
}
