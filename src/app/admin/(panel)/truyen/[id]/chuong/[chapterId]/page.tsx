import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye, FilePen, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { chapterPath } from "@/lib/text";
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
      <ChapterForm storyId={storyId} chapter={chapter} />
    </div>
  );
}
