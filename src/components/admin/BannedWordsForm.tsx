"use client";

import { Save } from "lucide-react";
import { saveBannedWords } from "@/app/admin/actions";
import { FormMessage, SubmitButton, useFormAction } from "./FormBits";

export function BannedWordsForm({ bannedWords }: { bannedWords: string }) {
  const { state, onSubmit, pending } = useFormAction(saveBannedWords);
  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-5 sm:p-6">
      <div>
        <label className="label" htmlFor="bannedWords">
          Từ cấm, mỗi dòng một từ hoặc cụm từ
        </label>
        <textarea
          id="bannedWords"
          name="bannedWords"
          defaultValue={bannedWords}
          rows={8}
          className="input font-mono text-sm"
          placeholder={"đồ ngốc\nlừa đảo"}
        />
        <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-ink-soft">
          <li>Không phân biệt chữ hoa, chữ thường. Bình luận dính từ cấm sẽ bị từ chối và người viết được báo để sửa lại.</li>
          <li>
            Bình luận gõ <strong>không dấu</strong> vẫn bị bắt (&ldquo;lua dao&rdquo; dính &ldquo;lừa đảo&rdquo;). Còn đã gõ có dấu thì
            phải đúng dấu, nên cấm &ldquo;ngu&rdquo; không chặn nhầm chữ &ldquo;ngủ&rdquo;.
          </li>
          <li>So theo cả tiếng: cấm &ldquo;ngu&rdquo; không chặn &ldquo;Nguyễn&rdquo;.</li>
        </ul>
      </div>
      <FormMessage state={state} />
      <SubmitButton pending={pending}>
        <Save size={17} /> Lưu từ cấm
      </SubmitButton>
    </form>
  );
}
