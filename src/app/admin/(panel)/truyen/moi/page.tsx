import Link from "next/link";
import { ArrowLeft, BookPlus } from "lucide-react";
import { StoryForm } from "@/components/admin/StoryForm";
import { PageHeader } from "@/components/admin/PageHeader";

export default function NewStoryPage() {
  return (
    <div className="max-w-3xl space-y-4">
      <Link href="/admin/truyen" className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-son">
        <ArrowLeft size={16} /> Danh sách truyện
      </Link>
      <PageHeader icon={BookPlus} title="Thêm truyện" description="Tạo truyện trước, sau đó thêm chương." />
      <StoryForm />
    </div>
  );
}
