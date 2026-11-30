"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  changePassword,
  login,
  register,
  requestPasswordReset,
  resetPassword,
  updateProfile,
  verifyEmail,
} from "@/app/reader-actions";
import { FormMessage, SubmitButton, useFormAction } from "@/components/admin/FormBits";
import { OtpInput } from "./OtpInput";

function Field({ id, label, hint, ...input }: { id: string; label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input id={id} name={id} className="input" aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-ink-soft">
          {hint}
        </p>
      )}
    </div>
  );
}

function PasswordField({
  id,
  label,
  autoComplete,
  hint,
}: {
  id: string;
  label: string;
  autoComplete: "current-password" | "new-password";
  hint?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={show ? "text" : "password"}
          className="input pr-11"
          autoComplete={autoComplete}
          aria-describedby={hint ? `${id}-hint` : undefined}
          required
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute inset-y-0 right-0 grid w-10 place-items-center text-ink-soft hover:text-son"
          aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          aria-pressed={show}
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-ink-soft">
          {hint}
        </p>
      )}
    </div>
  );
}

export function LoginForm({ next }: { next: string }) {
  const { state, onSubmit, pending } = useFormAction(login);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="tiep" value={next} />
      <Field id="email" label="Email" type="email" autoComplete="email" inputMode="email" required autoFocus />
      <PasswordField id="password" label="Mật khẩu" autoComplete="current-password" />
      <div className="-mt-1 text-right text-sm">
        <Link href="/quen-mat-khau" className="text-son underline-offset-4 hover:underline">
          Quên mật khẩu?
        </Link>
      </div>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="btn-son w-full">
        Đăng nhập
      </SubmitButton>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const { state, onSubmit, pending } = useFormAction(register);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="tiep" value={next} />
      <Field id="email" label="Email" type="email" autoComplete="email" inputMode="email" required autoFocus hint="Dùng để nhận mã xác minh, không hiện cho người khác." />
      <Field id="name" label="Tên hiển thị" autoComplete="nickname" required minLength={2} maxLength={30} hint="2–30 ký tự, hiện khi bạn bình luận." />
      <PasswordField id="password" label="Mật khẩu" autoComplete="new-password" hint="Ít nhất 8 ký tự." />
      <PasswordField id="confirm" label="Nhập lại mật khẩu" autoComplete="new-password" />
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="btn-son w-full">
        Tạo tài khoản
      </SubmitButton>
    </form>
  );
}

export function VerifyForm() {
  const { state, onSubmit, pending } = useFormAction(verifyEmail);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <OtpInput />
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="btn-son w-full">
        Xác minh
      </SubmitButton>
    </form>
  );
}

export function ForgotForm() {
  const { state, onSubmit, pending } = useFormAction(requestPasswordReset);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field id="email" label="Email đã đăng ký" type="email" autoComplete="email" inputMode="email" required autoFocus />
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="btn-son w-full">
        Gửi mã
      </SubmitButton>
    </form>
  );
}

export function ResetForm() {
  const { state, onSubmit, pending } = useFormAction(resetPassword);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <OtpInput />
      <PasswordField id="password" label="Mật khẩu mới" autoComplete="new-password" hint="Ít nhất 8 ký tự." />
      <PasswordField id="confirm" label="Nhập lại mật khẩu mới" autoComplete="new-password" />
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="btn-son w-full">
        Đặt lại mật khẩu
      </SubmitButton>
    </form>
  );
}

export function ProfileForm({ name }: { name: string }) {
  const { state, onSubmit, pending } = useFormAction(updateProfile);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field id="name" label="Tên hiển thị" defaultValue={name} autoComplete="nickname" required minLength={2} maxLength={30} />
      <FormMessage state={state} />
      <SubmitButton pending={pending}>Lưu tên</SubmitButton>
    </form>
  );
}

export function ChangePasswordForm() {
  const { state, onSubmit, pending } = useFormAction(changePassword);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <PasswordField id="current" label="Mật khẩu hiện tại" autoComplete="current-password" />
      <PasswordField id="password" label="Mật khẩu mới" autoComplete="new-password" hint="Ít nhất 8 ký tự. Các thiết bị khác sẽ bị đăng xuất." />
      <PasswordField id="confirm" label="Nhập lại mật khẩu mới" autoComplete="new-password" />
      <FormMessage state={state} />
      <SubmitButton pending={pending}>Đổi mật khẩu</SubmitButton>
    </form>
  );
}
