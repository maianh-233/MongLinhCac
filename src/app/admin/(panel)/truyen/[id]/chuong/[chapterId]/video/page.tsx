import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clapperboard, Laptop } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { canMakeVideo } from "@/lib/video/support";
import { PageHeader } from "@/components/admin/PageHeader";
import { VideoMaker } from "@/components/admin/video/VideoMaker";

function siteDomain() {
  try {
    const host = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "").host;
    return host.startsWith("localhost") || host.startsWith("127.") ? "" : host;
  } catch {
    return "";
  }
}

export default async function ChapterVideoPage({ params }: PageProps<"/admin/truyen/[id]/chuong/[chapterId]/video">) {
  const p = await params;
  const storyId = Number(p.id);
  const chapterId = Number(p.chapterId);
  if (!Number.isInteger(storyId) || !Number.isInteger(chapterId)) notFound();
  const chapter = await prisma.chapter.findFirst({
    where: { id: chapterId, storyId },
    include: { story: { select: { title: true, slug: true } } },
  });
  if (!chapter) notFound();
  const next = await prisma.chapter.findFirst({
    where: { storyId, number: { gt: chapter.number } },
    orderBy: { number: "asc" },
    select: { number: true },
  });

  return (
    <div className="space-y-4">
      <Link href={`/admin/truyen/${storyId}`} className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-son">
        <ArrowLeft size={16} /> {chapter.story.title}
      </Link>
      <PageHeader
        icon={Clapperboard}
        title={`Video TikTok · Chương ${chapter.number}`}
        description="Giọng đọc tiếng Việt của Windows + khung cảnh cổ phong, dựng ngay trên trình duyệt. Server không lưu video."
      />
      {canMakeVideo() ? (
        <VideoMaker
          storyTitle={chapter.story.title}
          slug={chapter.story.slug}
          chapterNumber={chapter.number}
          chapterTitle={chapter.title}
          content={chapter.content}
          nextNumber={next?.number ?? null}
          defaultDomain={siteDomain()}
        />
      ) : (
        <div className="card flex max-w-2xl items-start gap-4 p-6">
          <Laptop size={28} className="shrink-0 text-gold-dark" />
          <div className="space-y-2 text-sm text-ink-soft">
            <p className="font-semibold text-son-dark">Chỉ tạo được video khi chạy web trên máy Windows của bạn</p>
            <p>
              Giọng đọc lấy từ giọng tiếng Việt có sẵn của Windows (Microsoft An), nên máy chủ Vercel không có. Trên máy nhà, chạy{" "}
              <code className="rounded bg-paper-2 px-1.5 py-0.5 text-ink">npm run dev</code> với <code className="rounded bg-paper-2 px-1.5 py-0.5 text-ink">DATABASE_URL</code>{" "}
              trỏ vào database thật, rồi mở lại trang này ở <code className="rounded bg-paper-2 px-1.5 py-0.5 text-ink">localhost:3000/admin</code>.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
