// 1) Chặn sớm /admin khi chưa có cookie hợp lệ. Mỗi trang/hành động admin vẫn tự kiểm tra lại (requireAdmin).
// 2) Độc giả: JWT sắp hết hạn (còn dưới READER_RENEW_DAYS ngày) thì cấp JWT mới để không bị đăng xuất giữa chừng.
//    Proxy chỉ gia hạn, không quyết định quyền: getCurrentUser() vẫn đối chiếu DB (bị khóa, sessionVersion).
import { NextResponse, type NextRequest } from "next/server";
import {
  READER_COOKIE,
  READER_RENEW_DAYS,
  readerCookieOptions,
  SESSION_COOKIE,
  signReaderSession,
  verifyReaderToken,
  verifySessionToken,
} from "@/lib/session";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || (pathname.startsWith("/admin/") && !pathname.startsWith("/admin/login"))) {
    const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
    if (!session) return NextResponse.redirect(new URL("/admin/login", request.url));
    return NextResponse.next();
  }

  const raw = request.cookies.get(READER_COOKIE)?.value;
  if (!raw) return NextResponse.next();
  const token = await verifyReaderToken(raw);
  const response = NextResponse.next();
  if (!token) {
    // JWT hỏng hoặc hết hạn: xóa cookie cho sạch
    response.cookies.delete(READER_COOKIE);
  } else if (token.exp * 1000 - Date.now() < READER_RENEW_DAYS * 86_400_000) {
    response.cookies.set(READER_COOKIE, await signReaderSession(token.userId, token.version), readerCookieOptions);
  }
  return response;
}

export const config = {
  matcher: [
    "/admin",
    "/admin/((?!login).*)",
    // Trang độc giả có cookie mlc_reader (bỏ qua file tĩnh, ảnh, API)
    {
      source: "/((?!admin|api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)",
      // phải viết thẳng giá trị (matcher được đọc lúc build), trùng với READER_COOKIE
      has: [{ type: "cookie", key: "mlc_reader" }],
    },
  ],
};
