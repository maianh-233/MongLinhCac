import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = { title: "Quên mật khẩu", robots: { index: false } };

export default function ForgotPage() {
  return (
    <AuthShell
      title="Quên mật khẩu"
      subtitle="Nhập email đã đăng ký, chúng tôi sẽ gửi mã để đặt lại mật khẩu."
      footer={
        <Link href="/dang-nhap" className="text-son underline-offset-4 hover:underline">
          ‹ Quay lại đăng nhập
        </Link>
      }
    >
      <ForgotForm />
    </AuthShell>
  );
}
