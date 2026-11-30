// Đọc câu bằng giọng tiếng Việt của Windows để làm video (trang /admin/.../video).
// Chỉ chạy được khi web chạy trên máy Windows (npm run dev). Trên Vercel (Linux) API trả 501.
// Không lưu gì: file WAV tạm bị xóa ngay sau khi gửi về trình duyệt.
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { z } from "zod";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";
import { canMakeVideo } from "@/lib/video/support";

const run = promisify(execFile);

const Body = z.object({
  texts: z.array(z.string().trim().min(1).max(600)).min(1).max(100),
  rate: z.number().min(0.5).max(2).default(1),
});

export async function POST(request: Request) {
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });
  if (!canMakeVideo()) {
    return Response.json({ error: "Chỉ tạo được giọng đọc khi chạy web trên máy Windows" }, { status: 501 });
  }

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const { texts, rate } = parsed.data;

  const dir = await mkdtemp(path.join(tmpdir(), "mlc-tts-"));
  try {
    const inFile = path.join(dir, "texts.json");
    await writeFile(inFile, JSON.stringify(texts), "utf8");
    const script = path.join(process.cwd(), "scripts", "tts-windows.ps1");
    await run(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", script, "-InFile", inFile, "-OutDir", dir, "-Rate", String(rate)],
      { timeout: 180_000, windowsHide: true },
    );
    const clips = await Promise.all(texts.map(async (_, i) => (await readFile(path.join(dir, `${i}.wav`))).toString("base64")));
    return Response.json({ clips });
  } catch (err) {
    const stderr = String((err as { stderr?: unknown }).stderr ?? "");
    const error = stderr.includes("NO_VI_VOICE")
      ? "Máy chưa có giọng tiếng Việt. Cài trong Cài đặt › Thời gian & ngôn ngữ › Giọng nói."
      : "Không tạo được giọng đọc";
    console.error("[tts]", err);
    return Response.json({ error }, { status: 500 });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
