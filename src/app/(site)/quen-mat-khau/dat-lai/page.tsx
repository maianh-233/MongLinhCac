import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetForm } from "@/components/auth/AuthForms";
import { ResendOtp } from "@/components/auth/ResendOtp";
import { getPendingOtp, maskEmail } from "@/lib/pending-otp";
import { otpCooldown, OTP_MINUTES } from "@/lib/otp";

export const metadata: Metadata = { title: "Đặt lại mật khẩu", robots: { index: false } };

export default async function ResetPage() {
  const pending = await getPendingOtp("RESET");
  if (!pending) redirect("/quen-mat-khau");
  // Email không có tài khoản thì không có mã nào để tính giờ chờ: dùng 60s cho giống
  // trường hợp có tài khoản, để không đoán được email nào đã đăng ký.
  const wait = (await otpCooldown(pending.email, "RESET")) || 60;
  return (
    <AuthShell
      title="Đặt lại mật khẩu"
      subtitle={
        <>
          Nếu <b className="text-ink">{maskEmail(pending.email)}</b> có tài khoản, mã 6 số đã được gửi tới email này
          (hiệu lực {OTP_MINUTES} phút). Kiểm tra cả mục Spam.
        </>
      }
      footer={
        <div className="space-y-4">
          <ResendOtp purpose="RESET" initialWait={wait} />
          <p>
            <Link href="/quen-mat-khau" className="text-son underline-offset-4 hover:underline">
              Nhập email khác
            </Link>
          </p>
        </div>
      }
    >
      <ResetForm />
    </AuthShell>
  );
}
