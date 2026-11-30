import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/AuthForms";
import { getCurrentUser } from "@/lib/reader-auth";
import { safeNext } from "@/lib/auth-input";

export const metadata: Metadata = { title: "Đăng nhập", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/dang-nhap">) {
  const next = safeNext((await searchParams).tiep);
  if (await getCurrentUser()) redirect(next);
  const registerHref = next === "/" ? "/dang-ky" : `/dang-ky?tiep=${encodeURIComponent(next)}`;
  return (
    <AuthShell
      title="Đăng nhập"
      subtitle="Đăng nhập để chấm sao và bình luận truyện"
      footer={
        <>
          Chưa có tài khoản?{" "}
          <Link href={registerHref} className="font-semibold text-son underline-offset-4 hover:underline">
            Đăng ký
          </Link>
        </>
      }
    >
      <LoginForm next={next} />
    </AuthShell>
  );
}
