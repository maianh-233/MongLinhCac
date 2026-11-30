import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/dang-nhap", "/dang-ky", "/xac-minh", "/quen-mat-khau", "/tai-khoan"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
