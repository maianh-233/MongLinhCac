"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import type { FormState } from "@/app/admin/actions";

type Action<S extends FormState> = (state: S, formData: FormData) => Promise<S>;

/**
 * Gửi form tới server action mà KHÔNG xóa trắng form khi lỗi
 * (React 19 mặc định reset form sau mỗi lần gửi bằng <form action>).
 */
export function useFormAction<S extends FormState>(action: Action<S>) {
  const [state, dispatch, pending] = useActionState<S, FormData>(
    action as (state: Awaited<S>, formData: FormData) => Promise<S>,
    undefined as Awaited<S>,
  );
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    const data = new FormData(e.currentTarget, submitter);
    startTransition(() => dispatch(data));
  };
  return { state, onSubmit, pending };
}

export function SubmitButton({
  children,
  pending,
  className = "btn-son",
  name,
  value,
}: {
  children: React.ReactNode;
  pending: boolean;
  className?: string;
  name?: string;
  value?: string;
}) {
  return (
    <button type="submit" className={className} disabled={pending} name={name} value={value}>
      {pending ? "Đang xử lý…" : children}
    </button>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (state?.error)
    return (
      <p role="alert" className="rounded-sm border border-son/40 bg-son/10 px-3 py-2 text-sm text-son-dark">
        {state.error}
      </p>
    );
  if (state?.ok)
    return (
      <p role="status" className="rounded-sm border border-jade/40 bg-jade/10 px-3 py-2 text-sm text-jade">
        {state.ok}
      </p>
    );
  return null;
}

/** Nút xóa có hỏi xác nhận. Dùng trong <form action={serverAction}>. */
export function ConfirmButton({
  message,
  children,
  className = "btn-ghost",
  label,
}: {
  label?: string;
  message: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="submit"
      className={className}
      aria-label={label}
      title={label}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
