/* eslint-disable @next/next/no-img-element -- ảnh bìa là URL bất kỳ */
import Link from "next/link";
import { BookOpen, Eye, Pencil, Plus, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/text";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { PageHeader } from "@/components/admin/PageHeader";
import { Seal } from "@/components/Seal";

export default async function AdminStories({ searchParams }: PageProps<"/admin/truyen">) {
  const q = String((await searchParams).q ?? "").trim();
  const stories = await prisma.story.findMany({
    where: q
      ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { slug: { contains: slugify(q) || q } }] }
      : undefined,
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      slug: true,
      author: true,
      coverUrl: true,
      status: true,
      views: true,
      updatedAt: true,
      _count: { select: { chapters: true } },
    },
  });

  return (
    <div>
      <PageHeader
        icon={BookOpen}
        title="Truyện"
        description={`${stories.length} truyện${q ? ` khớp “${q}”` : ""}`}
        actions={
          <Link href="/admin/truyen/moi" className="btn-son">
            <Plus size={18} /> Thêm truyện
          </Link>
        }
      />

      <form className="relative mb-4 max-w-sm">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
        <input name="q" defaultValue={q} placeholder="Tìm truyện…" className="input !pl-9" aria-label="Tìm truyện" />
      </form>

      {stories.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-10 text-center text-ink-soft">
          <Seal size={48} char="書" />
          <p>{q ? "Không tìm thấy truyện nào." : "Chưa có truyện nào. Bấm “Thêm truyện” để bắt đầu."}</p>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-admin min-w-[640px]">
            <thead>
              <tr>
                <th>Truyện</th>
                <th>Tình trạng</th>
                <th className="!text-right">Chương</th>
                <th className="!text-right">Lượt đọc</th>
                <th className="!text-right">Cập nhật</th>
                <th className="w-24" />
              </tr>
            </thead>
            <tbody>
              {stories.map((s) => (
                <tr key={s.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="h-14 w-10 shrink-0 overflow-hidden rounded border border-gold/50 bg-son-dark">
                        {s.coverUrl ? (
                          <img src={s.coverUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="grid h-full place-items-center bg-gradient-to-b from-son to-son-deep font-serif text-sm font-bold text-gold-light">
                            {s.title.charAt(0)}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <Link href={`/admin/truyen/${s.id}`} className="font-semibold text-ink hover:text-son">
                          {s.title}
                        </Link>
                        <p className="truncate text-xs text-ink-soft">{s.author || `/truyen/${s.slug}`}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="text-right tabular-nums">{s._count.chapters}</td>
                  <td className="text-right tabular-nums">{s.views.toLocaleString("vi-VN")}</td>
                  <td className="text-right text-ink-soft">{s.updatedAt.toLocaleDateString("vi-VN")}</td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <Link href={`/admin/truyen/${s.id}`} className="icon-btn" title="Sửa" aria-label={`Sửa ${s.title}`}>
                        <Pencil size={16} />
                      </Link>
                      <Link href={`/truyen/${s.slug}`} target="_blank" className="icon-btn" title="Xem trên web" aria-label={`Xem ${s.title}`}>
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
    </div>
  );
}
