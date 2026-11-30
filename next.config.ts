import type { NextConfig } from "next";

// Header bảo mật cho mọi trang.
// CSP chỉ khóa những thứ chắc chắn không dùng (nhúng iframe, <base>, plugin, form gửi ra ngoài);
// không khóa script/ảnh vì ảnh bìa là link ngoài và trang đọc/làm video cần blob:, giọng đọc trình duyệt.
const csp = [
  "frame-ancestors 'none'", // không cho web khác nhúng trang vào iframe (chống clickjacking)
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(process.env.NODE_ENV === "production" ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" }, // trình duyệt cũ chưa hiểu frame-ancestors
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
