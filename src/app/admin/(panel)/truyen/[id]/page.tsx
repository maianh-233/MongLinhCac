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
import { Pagination, parsePage } from "@/components/Pagination";

const CHAPTERS_PER_PAGE = 50;

export default async function EditStoryPage({ params, searchParams }: PageProps<"/admin/truyen/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [story, chapterCount] = await Promise.all([
    prisma.story.findUnique({ where: { id } }),
    prisma.chapter.count({ where: { storyId: id } }),
  ]);
  if (!story) notFound();
  const pages = Math.max(1, Math.ceil(chapterCount / CHAPTERS_PER_PAGE));
  const page = parsePage((await searchParams).trang, pages);
  const chapters = await prisma.chapter.findMany({
    where: { storyId: id },
    orderBy: { number: "asc" },
    skip: (page - 1) * CHAPTERS_PER_PAGE,
    take: CHAPTERS_PER_PAGE,
    select: { id: true, number: true, title: true, views: true },
  });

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
            <StatusBadge status={story.status} /> {chapterCount} chương · {story.views.toLocaleString("vi-VN")} lượt đọc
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
          <h2 id="chuong" className="mb-3 flex scroll-mt-6 items-center gap-2 font-serif text-lg font-bold text-son-dark">
            <FileText size={17} /> Danh sách chương
            {pages > 1 && (
              <span className="text-sm font-normal text-ink-soft">
                ({(page - 1) * CHAPTERS_PER_PAGE + 1}–{Math.min(page * CHAPTERS_PER_PAGE, chapterCount)} / {chapterCount})
              </span>
            )}
          </h2>
          {chapterCount === 0 ? (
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
                  {chapters.map((c) => (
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
          <Pagination
            className="mt-4"
            label="Trang danh sách chương"
            page={page}
            totalPages={pages}
            href={(p) => `/admin/truyen/${story.id}${p > 1 ? `?trang=${p}` : ""}#chuong`}
          />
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
          <ConfirmButton message={`Xóa truyện "${story.title}" và toàn bộ ${chapterCount} chương?`}>
            <Trash2 size={16} /> Xóa truyện này
          </ConfirmButton>
        </form>
      </section>
    </div>
  );
}
