// Kiểm tra dữ liệu nhập cho tài khoản độc giả (dùng chung server action và test).
import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Email quá dài")
  .pipe(z.email("Email không hợp lệ"));

// bcrypt chỉ dùng 72 byte đầu nên giới hạn theo byte UTF-8
export const passwordSchema = z
  .string()
  .min(8, "Mật khẩu cần ít nhất 8 ký tự")
  .refine((s) => new TextEncoder().encode(s).length <= 72, "Mật khẩu quá dài (tối đa 72 ký tự)");

// Tên dễ bị dùng để giả mạo admin
const RESERVED = ["admin", "quan tri", "mong linh cac", "moderator", "ban quan tri"];

function plain(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase();
}

export const nameSchema = z
  .string()
  .transform((s) => s.normalize("NFC").replace(/\s+/g, " ").trim())
  .pipe(
    z
      .string()
      .min(2, "Tên hiển thị cần ít nhất 2 ký tự")
      .max(30, "Tên hiển thị tối đa 30 ký tự")
      .refine((s) => !/[\p{C}<>]/u.test(s), "Tên hiển thị có ký tự không hợp lệ")
      .refine((s) => !RESERVED.some((r) => plain(s).includes(r)), "Tên hiển thị này không được dùng"),
  );

export const otpSchema = z
  .string()
  .transform((s) => s.replace(/\D/g, ""))
  .pipe(z.string().length(6, "Mã gồm 6 chữ số"));

/**
 * Chỉ nhận đường dẫn nội bộ ("/truyen/abc"), để không ai lợi dụng link đăng nhập
 * chuyển người dùng sang web lạ ("//web-la.com", "https://...", "/\\web-la.com").
 */
export function safeNext(raw: unknown, fallback = "/") {
  if (typeof raw !== "string" || raw.length > 500) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  if ([...raw].some((c) => c.charCodeAt(0) < 32)) return fallback;
  // không quay lại chính các trang đăng nhập
  if (/^\/(dang-nhap|dang-ky|xac-minh|quen-mat-khau)(\/|\?|$)/.test(raw)) return fallback;
  return raw;
}
