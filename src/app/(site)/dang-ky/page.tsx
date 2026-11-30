import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/AuthForms";
import { getCurrentUser } from "@/lib/reader-auth";
import { safeNext } from "@/lib/auth-input";

export const metadata: Metadata = { title: "Đăng ký", robots: { index: false } };

export default async function RegisterPage({ searchParams }: PageProps<"/dang-ky">) {
  const next = safeNext((await searchParams).tiep);
  if (await getCurrentUser()) redirect(next);
  const loginHref = next === "/" ? "/dang-nhap" : `/dang-nhap?tiep=${encodeURIComponent(next)}`;
  return (
    <AuthShell
      title="Tạo tài khoản"
      subtitle="Miễn phí. Mã xác minh sẽ được gửi về email của bạn."
      footer={
        <>
          Đã có tài khoản?{" "}
          <Link href={loginHref} className="font-semibold text-son underline-offset-4 hover:underline">
            Đăng nhập
          </Link>
        </>
      }
    >
      <RegisterForm next={next} />
    </AuthShell>
  );
}
