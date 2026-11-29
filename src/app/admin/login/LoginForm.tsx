"use client";

import { LogIn } from "lucide-react";
import { login } from "../actions";
import { FormMessage, SubmitButton, useFormAction } from "@/components/admin/FormBits";

export function LoginForm() {
  const { state, onSubmit, pending } = useFormAction(login);
  return (
    <form onSubmit={onSubmit} className="mt-7 space-y-4">
      <div>
        <label htmlFor="username" className="label">
          Tên đăng nhập
        </label>
        <input id="username" name="username" className="input" autoComplete="username" required />
      </div>
      <div>
        <label htmlFor="password" className="label">
          Mật khẩu
        </label>
        <input id="password" name="password" type="password" className="input" autoComplete="current-password" required />
      </div>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="btn-son w-full">
        <LogIn size={17} /> Đăng nhập
      </SubmitButton>
    </form>
  );
}
