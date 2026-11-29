"use client";

import { Plus } from "lucide-react";
import { useEffect, useRef } from "react";
import { createLink } from "@/app/admin/actions";
import { FormMessage, SubmitButton, useFormAction } from "./FormBits";

export function LinkForm() {
  const { state, onSubmit, pending } = useFormAction(createLink);
  const formRef = useRef<HTMLFormElement>(null);

  // thêm xong thì xóa trắng ô nhập
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} onSubmit={onSubmit} className="card space-y-3 p-5">
      <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
        <div>
          <label className="label" htmlFor="label">
            Ghi chú
          </label>
          <input id="label" name="label" className="input" placeholder="Ví dụ: Sale 12.12" />
        </div>
        <div>
          <label className="label" htmlFor="url">
            Link tiếp thị *
          </label>
          <input id="url" name="url" className="input" placeholder="https://s.shopee.vn/…" required />
        </div>
      </div>
      <FormMessage state={state} />
      <SubmitButton pending={pending}>
        <Plus size={17} /> Thêm link
      </SubmitButton>
    </form>
  );
}
