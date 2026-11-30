// Lấy IP người gửi request (trên Vercel nằm ở x-forwarded-for) và băm để lưu DB mà không giữ IP gốc.
import { createHash } from "node:crypto";
import { headers } from "next/headers";

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";
}

/** sha256(ip + SESSION_SECRET): cùng IP luôn ra cùng một chuỗi, nhưng không suy ngược ra IP được. */
export function hashIp(ip: string) {
  return createHash("sha256")
    .update(`${ip}:${process.env.SESSION_SECRET ?? ""}`)
    .digest("hex");
}
