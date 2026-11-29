import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";
import { Seal } from "@/components/Seal";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Đăng nhập quản trị", robots: { index: false } };

export default async function LoginPage() {
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (session) redirect("/admin");

  return (
    <main className="flex flex-1 items-center justify-center bg-son-deep/5 px-4 py-16">
      <div className="frame w-full max-w-sm px-7 py-9">
        <div className="flex flex-col items-center text-center">
          <Seal size={54} />
          <h1 className="mt-4 font-serif text-2xl font-bold text-son-dark">Mộng Linh Các</h1>
          <p className="text-sm text-ink-soft">Khu vực quản trị</p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
