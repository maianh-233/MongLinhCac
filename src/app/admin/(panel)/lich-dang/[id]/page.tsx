import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarCog } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { toVnInput } from "@/lib/schedule";
import { PageHeader } from "@/components/admin/PageHeader";
import { PostForm } from "@/components/admin/PostForm";

export default async function EditPostPage({ params }: PageProps<"/admin/lich-dang/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [post, stories] = await Promise.all([
    prisma.postSchedule.findUnique({ where: { id } }),
    prisma.story.findMany({
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, author: true, description: true, genres: true, slug: true },
    }),
  ]);
  if (!post) notFound();

  return (
    <div className="max-w-3xl space-y-4">
      <Link href="/admin/lich-dang" className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-son">
        <ArrowLeft size={16} /> Lịch đăng
      </Link>
      <PageHeader icon={CalendarCog} title="Sửa lịch đăng" />
      <PostForm
        stories={stories}
        siteUrl={process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}
        defaultWhen={toVnInput(post.scheduledAt)}
        post={{
          id: post.id,
          storyId: post.storyId,
          platform: post.platform,
          scheduledAt: toVnInput(post.scheduledAt),
          repeat: post.repeat,
          note: post.note,
          caption: post.caption,
        }}
      />
    </div>
  );
}
