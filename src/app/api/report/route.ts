import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { clientIp, hashIp } from "@/lib/client-ip";
import { getCurrentUser } from "@/lib/reader-auth";
import { REPORTS_PER_HOUR, REPORT_DEDUPE_HOURS, REPORT_NOTE_MAX, REPORT_REASONS, type ReportReasonKey } from "@/lib/reports";

const Body = z.object(
  {
    chapterId: z.number({ error: "Thiếu chương" }).int().positive(),
    reason: z.enum(Object.keys(REPORT_REASONS) as [ReportReasonKey, ...ReportReasonKey[]], { error: "Chọn lý do báo lỗi" }),
    note: z.string().trim().max(REPORT_NOTE_MAX, `Ghi chú tối đa ${REPORT_NOTE_MAX} ký tự`).default(""),
  },
  { error: "Dữ liệu không hợp lệ" },
);

const json = (data: object, status = 200) => Response.json(data, { status });

/** Độc giả báo chương lỗi. Ai cũng báo được; đã đăng nhập thì gắn tên người báo. */
export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }, 400);
  const { chapterId, reason, note } = parsed.data;

  const chapter = await prisma.chapter.findUnique({ where: { id: chapterId }, select: { id: true } });
  if (!chapter) return json({ error: "Không tìm thấy chương" }, 404);

  const ipHash = hashIp(await clientIp());
  const now = Date.now();

  // Cùng IP đã báo chương này trong 24 giờ: vẫn trả "đã nhận", không tạo dòng mới
  const dup = await prisma.chapterReport.findFirst({
    where: { chapterId, ipHash, createdAt: { gte: new Date(now - REPORT_DEDUPE_HOURS * 3_600_000) } },
    select: { id: true },
  });
  if (dup) return json({ ok: true });

  const lastHour = await prisma.chapterReport.count({ where: { ipHash, createdAt: { gte: new Date(now - 3_600_000) } } });
  if (lastHour >= REPORTS_PER_HOUR) return json({ error: "Bạn báo lỗi nhiều quá, thử lại sau 1 giờ nhé." }, 429);

  const user = await getCurrentUser();
  await prisma.chapterReport.create({ data: { chapterId, reason, note, ipHash, userId: user?.id ?? null } });
  return json({ ok: true });
}
