import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FilePlus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ChapterForm } from "@/components/admin/ChapterForm";
import { PageHeader } from "@/components/admin/PageHeader";

export default async function NewChapterPage({ params }: PageProps<"/admin/truyen/[id]/chuong/moi">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const story = await prisma.story.findUnique({ where: { id }, select: { id: true, title: true } });
  if (!story) notFound();
  const last = await prisma.chapter.findFirst({ where: { storyId: id }, orderBy: { number: "desc" }, select: { number: true } });

  return (
    <div className="max-w-4xl space-y-4">
      <Link href={`/admin/truyen/${story.id}`} className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-son">
        <ArrowLeft size={16} /> {story.title}
      </Link>
      <PageHeader icon={FilePlus} title="Thêm chương" description={story.title} />
      <ChapterForm storyId={story.id} defaultNumber={(last?.number ?? 0) + 1} />
    </div>
  );
}
