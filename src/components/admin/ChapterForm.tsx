"use client";

import { ListPlus, Save } from "lucide-react";
import { useState } from "react";
import { saveChapter } from "@/app/admin/actions";
import { FormMessage, SubmitButton, useFormAction } from "./FormBits";

type Props = {
  storyId: number;
  chapter?: { id: number; number: number; title: string; content: string };
  defaultNumber?: number;
};

export function ChapterForm({ storyId, chapter, defaultNumber }: Props) {
  const { state, onSubmit, pending } = useFormAction(saveChapter);
  const [length, setLength] = useState(chapter?.content.length ?? 0);

  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-5 sm:p-6">
      <input type="hidden" name="storyId" value={storyId} />
      {chapter && <input type="hidden" name="id" value={chapter.id} />}
      <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
        <div>
          <label className="label" htmlFor="number">
            Số chương *
          </label>
          <input
            id="number"
            name="number"
            type="number"
            min={1}
            className="input"
            defaultValue={chapter?.number ?? defaultNumber}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="title">
            Tên chương
          </label>
          <input id="title" name="title" className="input" defaultValue={chapter?.title} placeholder="Ví dụ: Gặp gỡ" />
        </div>
      </div>
      <div>
        <div className="flex items-baseline justify-between">
          <label className="label" htmlFor="content">
            Nội dung *
          </label>
          <span className="text-xs text-ink-soft">{length.toLocaleString("vi-VN")} ký tự</span>
        </div>
        <textarea
          id="content"
          name="content"
          rows={22}
          className="input font-serif leading-relaxed"
          defaultValue={chapter?.content}
          onChange={(e) => setLength(e.target.value.length)}
          placeholder="Dán nội dung chương vào đây. Mỗi dòng là một đoạn."
          required
        />
      </div>
      <FormMessage state={state} />
      <div className="flex flex-wrap gap-3">
        <SubmitButton pending={pending}>
          <Save size={17} /> Lưu chương
        </SubmitButton>
        {!chapter && (
          <SubmitButton pending={pending} className="btn-ghost" name="then" value="next">
            <ListPlus size={17} /> Lưu & thêm chương tiếp
          </SubmitButton>
        )}
      </div>
    </form>
  );
}
