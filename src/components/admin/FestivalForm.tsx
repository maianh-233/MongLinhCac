"use client";

import { useState } from "react";
import { Ban, Check, Save } from "lucide-react";
import { saveFestival } from "@/app/admin/actions";
import { FESTIVALS, getFestival } from "@/lib/festivals";
import { FestivalArt } from "@/components/festival/FestivalArt";
import { FormMessage, SubmitButton, useFormAction } from "./FormBits";

type Props = { settings: { festival: string; festivalGreeting: string; festivalEffects: boolean } };

export function FestivalForm({ settings }: Props) {
  const { state, onSubmit, pending } = useFormAction(saveFestival);
  const [picked, setPicked] = useState(settings.festival);
  const current = getFestival(picked);

  return (
    <form onSubmit={onSubmit} className="card space-y-5 p-5 sm:p-6">
      <fieldset>
        <legend className="label">Chọn giao diện</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Option checked={picked === ""} onPick={() => setPicked("")} value="" title="Không trang trí" hint="Giao diện thường hằng ngày">
            <div className="grid h-full place-items-center text-gold-light/70">
              <Ban size={28} strokeWidth={1.5} />
            </div>
          </Option>
          {FESTIVALS.map((f) => (
            <Option key={f.id} checked={picked === f.id} onPick={() => setPicked(f.id)} value={f.id} title={f.name} hint={f.when}>
              <FestivalArt kind={f.art} uid={`opt-${f.id}`} className="h-full w-full" />
            </Option>
          ))}
        </div>
      </fieldset>

      <div>
        <label className="label" htmlFor="festivalGreeting">
          Lời chúc riêng (không bắt buộc)
        </label>
        <input
          id="festivalGreeting"
          name="festivalGreeting"
          className="input"
          maxLength={80}
          defaultValue={settings.festivalGreeting}
          placeholder={current ? current.greeting : "Để trống thì dùng câu mặc định của ngày lễ"}
        />
        <p className="mt-1 text-sm text-ink-soft">Để trống thì dùng câu mặc định{current ? `: “${current.greeting}”` : ""}.</p>
      </div>

      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" name="festivalEffects" defaultChecked={settings.festivalEffects} className="h-4 w-4 translate-y-1 accent-son" />
        <span>
          <span className="font-semibold">Hiệu ứng rơi (hoa mai, cánh sen, tuyết…)</span>
          <span className="block text-sm text-ink-soft">
            Không hiện ở trang đọc chương để độc giả đọc không bị rối mắt. Máy bật &ldquo;giảm chuyển động&rdquo; cũng không hiện.
          </span>
        </span>
      </label>

      <FormMessage state={state} />
      <SubmitButton pending={pending}>
        <Save size={17} /> {picked ? "Lưu & bật giao diện" : "Lưu"}
      </SubmitButton>
    </form>
  );
}

function Option({
  checked,
  onPick,
  value,
  title,
  hint,
  children,
}: {
  checked: boolean;
  onPick: () => void;
  value: string;
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <label
      className={`relative flex cursor-pointer flex-col overflow-hidden rounded-lg border-2 bg-paper-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-son/40 ${
        checked ? "border-son" : "border-gold/40 hover:border-gold"
      }`}
    >
      <input type="radio" name="festival" value={value} checked={checked} onChange={onPick} className="sr-only" />
      <div className="relative h-20 bg-gradient-to-br from-son-dark via-son to-son-deep p-1.5">
        <div className="pattern-clouds absolute inset-0" aria-hidden />
        <div className="relative h-full">{children}</div>
      </div>
      <div className="p-2.5">
        <p className="text-sm font-semibold leading-snug">{title}</p>
        <p className="mt-0.5 text-xs text-ink-soft">{hint}</p>
      </div>
      {checked && (
        <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full border border-son-dark bg-gold-light text-son-dark shadow">
          <Check size={14} strokeWidth={3} />
        </span>
      )}
    </label>
  );
}
