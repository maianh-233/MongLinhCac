import Link from "next/link";
import { ArrowLeft, CalendarPlus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { defaultPostTime } from "@/lib/schedule";
import { PageHeader } from "@/components/admin/PageHeader";
import { PostForm } from "@/components/admin/PostForm";

export default async function NewPostPage({ searchParams }: PageProps<"/admin/lich-dang/moi">) {
  const preset = Number((await searchParams).truyen) || undefined;
  const stories = await prisma.story.findMany({
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, author: true, description: true, genres: true, slug: true },
  });

  return (
    <div className="max-w-3xl space-y-4">
      <Link href="/admin/lich-dang" className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-son">
        <ArrowLeft size={16} /> Lịch đăng
      </Link>
      <PageHeader icon={CalendarPlus} title="Thêm lịch đăng" description="Chọn truyện, nền tảng và giờ đăng. Văn án có thể tự soạn." />
      <PostForm
        stories={stories}
        siteUrl={process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}
        defaultWhen={defaultPostTime()}
        presetStoryId={preset}
      />
    </div>
  );
}
