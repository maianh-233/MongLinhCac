import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clapperboard, Eye, FilePen, Flag, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { chapterPath } from "@/lib/text";
import { REPORT_REASONS } from "@/lib/reports";
import { ChapterForm } from "@/components/admin/ChapterForm";
import { ConfirmButton } from "@/components/admin/FormBits";
import { PageHeader } from "@/components/admin/PageHeader";
import { deleteChapter } from "@/app/admin/actions";

export default async function EditChapterPage({ params }: PageProps<"/admin/truyen/[id]/chuong/[chapterId]">) {
  const p = await params;
  const storyId = Number(p.id);
  const chapterId = Number(p.chapterId);
  if (!Number.isInteger(storyId) || !Number.isInteger(chapterId)) notFound();
  const chapter = await prisma.chapter.findFirst({
    where: { id: chapterId, storyId },
    include: { story: { select: { title: true, slug: true } } },
  });
  if (!chapter) notFound();
  const reports = await prisma.chapterReport.findMany({
    where: { chapterId, status: "OPEN" },
    orderBy: { id: "asc" },
    select: { id: true, reason: true, note: true },
  });

  return (
    <div className="max-w-4xl space-y-4">
      <Link href={`/admin/truyen/${storyId}`} className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-son">
        <ArrowLeft size={16} /> {chapter.story.title}
      </Link>
      <PageHeader
        icon={FilePen}
        title={`Sửa chương ${chapter.number}`}
        description={`${chapter.views.toLocaleString("vi-VN")} lượt đọc`}
        actions={
          <>
            <Link href={`/admin/truyen/${storyId}/chuong/${chapter.id}/video`} className="btn-ghost">
              <Clapperboard size={16} /> Tạo video
            </Link>
            <Link href={chapterPath(chapter.story.slug, chapter.number)} target="_blank" className="btn-ghost">
              <Eye size={16} /> Xem
            </Link>
            <form action={deleteChapter}>
              <input type="hidden" name="id" value={chapter.id} />
              <input type="hidden" name="storyId" value={storyId} />
              <ConfirmButton message={`Xóa chương ${chapter.number}?`}>
                <Trash2 size={16} /> Xóa
              </ConfirmButton>
            </form>
          </>
        }
      />
      {reports.length > 0 && (
        <div className="card border-son/40 bg-son/5 p-4 text-sm">
          <p className="flex items-center gap-2 font-semibold text-son-dark">
            <Flag size={16} /> Độc giả đang báo {reports.length} lỗi ở chương này
          </p>
          <ul className="mt-2 list-disc space-y-0.5 pl-5">
            {reports.map((r) => (
              <li key={r.id}>
                <strong>{REPORT_REASONS[r.reason]}</strong>
                {r.note && <span className="whitespace-pre-line">: {r.note}</span>}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-ink-soft">Lưu chương xong, các báo lỗi này sẽ tự được đánh dấu đã xử lý.</p>
        </div>
      )}
      <ChapterForm storyId={storyId} chapter={chapter} />
    </div>
  );
}
