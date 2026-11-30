import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { VerifyForm } from "@/components/auth/AuthForms";
import { ResendOtp } from "@/components/auth/ResendOtp";
import { getPendingOtp, maskEmail } from "@/lib/pending-otp";
import { otpCooldown, OTP_MINUTES } from "@/lib/otp";

export const metadata: Metadata = { title: "Xác minh email", robots: { index: false } };

export default async function VerifyPage() {
  const pending = await getPendingOtp("VERIFY");
  if (!pending) redirect("/dang-nhap");
  const wait = await otpCooldown(pending.email, "VERIFY");
  return (
    <AuthShell
      title="Xác minh email"
      subtitle={
        <>
          Nhập mã 6 số vừa gửi tới <b className="text-ink">{maskEmail(pending.email)}</b>. Mã có hiệu lực {OTP_MINUTES} phút.
        </>
      }
      footer={
        <div className="space-y-4">
          <ResendOtp purpose="VERIFY" initialWait={wait} />
          <p>
            Sai email?{" "}
            <Link href="/dang-ky" className="text-son underline-offset-4 hover:underline">
              Đăng ký lại
            </Link>
          </p>
        </div>
      }
    >
      <VerifyForm />
    </AuthShell>
  );
}
