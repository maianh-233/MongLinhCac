// Gửi email qua SMTP (mặc định Gmail: smtp.gmail.com, cổng 465, "Mật khẩu ứng dụng").
// Khi có tên miền riêng muốn đổi sang Resend... thì chỉ cần sửa file này.
import nodemailer from "nodemailer";

type Mail = { to: string; subject: string; text: string; html: string };

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

function smtpConfigured() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransporter() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT || 465);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

export class MailError extends Error {}

export async function sendMail(mail: Mail) {
  if (!smtpConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new MailError("Chưa cấu hình SMTP_HOST / SMTP_USER / SMTP_PASS");
    }
    // Chạy trên máy chưa có SMTP: in ra console để thử
    console.info(`\n[mail] Tới: ${mail.to}\n[mail] Tiêu đề: ${mail.subject}\n${mail.text}\n`);
    return;
  }
  try {
    await getTransporter().sendMail({
      from: process.env.MAIL_FROM || `Mộng Linh Các <${process.env.SMTP_USER}>`,
      ...mail,
      signal: AbortSignal.timeout(20_000),
    });
  } catch (e) {
    console.error("[mail] Gửi email thất bại:", e);
    throw new MailError("Gửi email thất bại");
  }
}

const PURPOSE_TEXT = {
  VERIFY: { subject: "xác minh tài khoản", lead: "Bạn vừa đăng ký tài khoản tại Mộng Linh Các." },
  RESET: { subject: "đặt lại mật khẩu", lead: "Bạn vừa yêu cầu đặt lại mật khẩu tại Mộng Linh Các." },
} as const;

/** Email chứa mã OTP, có cả bản chữ thường cho trình đọc email không hiện HTML. */
export function otpMail(to: string, code: string, purpose: keyof typeof PURPOSE_TEXT, minutes: number): Mail {
  const p = PURPOSE_TEXT[purpose];
  const subject = `Mã ${p.subject} Mộng Linh Các: ${code}`;
  const text = [
    p.lead,
    "",
    `Mã của bạn: ${code}`,
    `Mã hết hạn sau ${minutes} phút. Không chia sẻ mã này cho bất kỳ ai.`,
    "",
    "Nếu không phải bạn yêu cầu, hãy bỏ qua email này.",
  ].join("\n");
  const html = `<!doctype html>
<html lang="vi"><body style="margin:0;background:#f4ead6;font-family:Georgia,'Times New Roman',serif;color:#2a1712">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;background:#fbf6ea;border:1px solid #c9a14a">
        <tr><td style="background:#6b0f13;color:#e9d29a;padding:18px 24px;font-size:20px;font-weight:bold;letter-spacing:1px">Mộng Linh Các</td></tr>
        <tr><td style="padding:24px">
          <p style="margin:0 0 16px">${p.lead}</p>
          <p style="margin:0 0 8px;font-size:14px;color:#5b4336">Mã của bạn:</p>
          <p style="margin:0 0 20px;font-size:34px;font-weight:bold;letter-spacing:10px;color:#9b1c1c">${code}</p>
          <p style="margin:0 0 8px;font-size:14px">Mã hết hạn sau <b>${minutes} phút</b>. Không chia sẻ mã này cho bất kỳ ai.</p>
          <p style="margin:16px 0 0;font-size:13px;color:#5b4336">Nếu không phải bạn yêu cầu, hãy bỏ qua email này.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
  return { to, subject, text, html };
}
