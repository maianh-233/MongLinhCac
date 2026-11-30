import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarPlus, Clapperboard, Eye, FileText, Pencil, Pin, PinOff, Plus, ScrollText, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { chapterPath } from "@/lib/text";
import { StoryForm } from "@/components/admin/StoryForm";
import { ConfirmButton } from "@/components/admin/FormBits";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { deleteStory, togglePin } from "@/app/admin/actions";

export default async function EditStoryPage({ params }: PageProps<"/admin/truyen/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const story = await prisma.story.findUnique({
    where: { id },
    include: {
      chapters: { orderBy: { number: "asc" }, select: { id: true, number: true, title: true, views: true } },
    },
  });
  if (!story) notFound();

  return (
    <div className="space-y-6">
      <Link href="/admin/truyen" className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-son">
        <ArrowLeft size={16} /> Danh sách truyện
      </Link>
      <PageHeader
        icon={ScrollText}
        title={story.title}
        description={
          <span className="flex items-center gap-2">
            <StatusBadge status={story.status} /> {story.chapters.length} chương · {story.views.toLocaleString("vi-VN")} lượt đọc
          </span>
        }
        actions={
          <>
            <form action={togglePin}>
              <input type="hidden" name="id" value={story.id} />
              <button className={`btn-ghost ${story.pinnedAt ? "!border-son !bg-son/10" : ""}`} title="Truyện ghim hiện ở mục “Truyện đề cử” trang chủ">
                {story.pinnedAt ? (
                  <>
                    <PinOff size={16} /> Bỏ ghim đề cử
                  </>
                ) : (
                  <>
                    <Pin size={16} /> Ghim đề cử
                  </>
                )}
              </button>
            </form>
            <Link href={`/admin/lich-dang/moi?truyen=${story.id}`} className="btn-ghost">
              <CalendarPlus size={16} /> Lên lịch đăng
            </Link>
            <Link href={`/truyen/${story.slug}`} target="_blank" className="btn-ghost">
              <Eye size={16} /> Xem trên web
            </Link>
            <Link href={`/admin/truyen/${story.id}/chuong/moi`} className="btn-son">
              <Plus size={18} /> Thêm chương
            </Link>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_1.1fr]">
        <div>
          <h2 className="mb-3 flex items-center gap-2 font-serif text-lg font-bold text-son-dark">
            <Pencil size={17} /> Thông tin truyện
          </h2>
          <StoryForm story={story} />
        </div>

        <section>
          <h2 className="mb-3 flex items-center gap-2 font-serif text-lg font-bold text-son-dark">
            <FileText size={17} /> Danh sách chương
          </h2>
          {story.chapters.length === 0 ? (
            <div className="card flex flex-col items-center gap-3 p-8 text-center text-ink-soft">
              <FileText size={32} className="text-gold-dark" />
              <p>Chưa có chương nào.</p>
              <Link href={`/admin/truyen/${story.id}/chuong/moi`} className="btn-son">
                <Plus size={18} /> Thêm chương đầu tiên
              </Link>
            </div>
          ) : (
            <div className="card max-h-[640px] overflow-auto">
              <table className="table-admin">
                <thead className="sticky top-0">
                  <tr>
                    <th>Chương</th>
                    <th className="!text-right">Lượt đọc</th>
                    <th className="w-32" />
                  </tr>
                </thead>
                <tbody>
                  {story.chapters.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <Link href={`/admin/truyen/${story.id}/chuong/${c.id}`} className="hover:text-son">
                          <span className="font-semibold text-son-dark">Chương {c.number}</span>
                          {c.title && <span className="text-ink-soft">: {c.title}</span>}
                        </Link>
                      </td>
                      <td className="text-right tabular-nums">{c.views.toLocaleString("vi-VN")}</td>
                      <td>
                        <div className="flex justify-end gap-1">
                          <Link href={`/admin/truyen/${story.id}/chuong/${c.id}`} className="icon-btn" title="Sửa" aria-label={`Sửa chương ${c.number}`}>
                            <Pencil size={16} />
                          </Link>
                          <Link href={`/admin/truyen/${story.id}/chuong/${c.id}/video`} className="icon-btn" title="Tạo video TikTok" aria-label={`Tạo video chương ${c.number}`}>
                            <Clapperboard size={16} />
                          </Link>
                          <Link href={chapterPath(story.slug, c.number)} target="_blank" className="icon-btn" title="Xem" aria-label={`Xem chương ${c.number}`}>
                            <Eye size={16} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section className="card flex flex-wrap items-center justify-between gap-4 border-son/40 p-5">
        <div>
          <h2 className="flex items-center gap-2 font-semibold text-son-dark">
            <Trash2 size={17} /> Xóa truyện
          </h2>
          <p className="mt-1 text-sm text-ink-soft">Xóa truyện sẽ xóa luôn toàn bộ chương. Không thể hoàn tác.</p>
        </div>
        <form action={deleteStory}>
          <input type="hidden" name="id" value={story.id} />
          <ConfirmButton message={`Xóa truyện "${story.title}" và toàn bộ ${story.chapters.length} chương?`}>
            <Trash2 size={16} /> Xóa truyện này
          </ConfirmButton>
        </form>
      </section>
    </div>
  );
}
