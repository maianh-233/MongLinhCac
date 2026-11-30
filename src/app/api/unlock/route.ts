import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { vnDate } from "@/lib/text";
import { clientIp, hashIp } from "@/lib/client-ip";
import { countAttempts, recordAttempt } from "@/lib/rate-limit";

/** Một IP được tính tối đa chừng này lượt bấm link mỗi giờ, để số liệu thống kê không bị bơm khống */
const CLICKS_PER_HOUR = 60;

const Body = z.object({
  chapterId: z.number().int().positive(),
  linkId: z.number().int().positive(),
});

/** Ghi một lượt bấm link Shopee để mở khóa chương. */
export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });

  const link = await prisma.affiliateLink.findUnique({ where: { id: parsed.data.linkId }, select: { id: true } });
  if (!link) return new Response(null, { status: 404 });

  const ipKey = hashIp(await clientIp());
  if ((await countAttempts("click", ipKey, 60)) >= CLICKS_PER_HOUR) return new Response(null, { status: 204 });
  await recordAttempt("click", ipKey);

  const date = vnDate();
  await prisma.$transaction([
    prisma.affiliateLink.update({ where: { id: link.id }, data: { clicks: { increment: 1 } } }),
    prisma.dailyStat.upsert({ where: { date }, create: { date, clicks: 1 }, update: { clicks: { increment: 1 } } }),
  ]);
  return new Response(null, { status: 204 });
}
