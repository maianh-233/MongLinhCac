/* eslint-disable @next/next/no-img-element -- ảnh bìa là URL bất kỳ */
import Link from "next/link";
import { BookOpen, Eye, Pencil, Pin, PinOff, Plus, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/text";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { PageHeader } from "@/components/admin/PageHeader";
import { Seal } from "@/components/Seal";
import { togglePin } from "@/app/admin/actions";
import { FEATURED_LIMIT } from "@/lib/settings";
import { Pagination, parsePage } from "@/components/Pagination";

const PAGE_SIZE = 20;

export default async function AdminStories({ searchParams }: PageProps<"/admin/truyen">) {
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim();
  const where = q
    ? { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { slug: { contains: slugify(q) || q } }] }
    : undefined;
  const [total, pinnedCount] = await Promise.all([
    prisma.story.count({ where }),
    prisma.story.count({ where: { pinnedAt: { not: null } } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = parsePage(sp.trang, pages);
  const href = (p: number) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (p > 1) u.set("trang", String(p));
    const s = u.toString();
    return `/admin/truyen${s ? `?${s}` : ""}`;
  };
  const stories = await prisma.story.findMany({
    where,
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    // truyện đang ghim lên đầu, mới ghim trước
    orderBy: [{ pinnedAt: { sort: "desc", nulls: "last" } }, { updatedAt: "desc" }],
    select: {
      id: true,
      title: true,
      slug: true,
      author: true,
      coverUrl: true,
      status: true,
      views: true,
      pinnedAt: true,
      updatedAt: true,
      _count: { select: { chapters: true } },
    },
  });

  return (
    <div>
      <PageHeader
        icon={BookOpen}
        title="Truyện"
        description={`${total} truyện${q ? ` khớp “${q}”` : ""}${pinnedCount ? ` · ${pinnedCount} đang đề cử` : ""}`}
        actions={
          <Link href="/admin/truyen/moi" className="btn-son">
            <Plus size={18} /> Thêm truyện
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <form className="relative w-full max-w-sm">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
          <input name="q" defaultValue={q} placeholder="Tìm truyện…" className="input !pl-9" aria-label="Tìm truyện" />
        </form>
        <p className="flex items-center gap-1.5 text-sm text-ink-soft">
          <Pin size={14} className="text-son" /> Bấm ghim để đưa truyện lên mục &ldquo;Truyện đề cử&rdquo; trang chủ (hiện {FEATURED_LIMIT} truyện ghim mới nhất).
        </p>
      </div>
      {pinnedCount > FEATURED_LIMIT && (
        <p className="mb-4 rounded-sm border border-gold/60 bg-gold-light/30 px-3 py-2 text-sm text-ink-soft">
          Đang ghim {pinnedCount} truyện nhưng trang chủ chỉ hiện {FEATURED_LIMIT} truyện ghim gần nhất. Bỏ ghim bớt truyện cũ nếu muốn.
        </p>
      )}

      {stories.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-10 text-center text-ink-soft">
          <Seal size={48} char="書" />
          <p>{q ? "Không tìm thấy truyện nào." : "Chưa có truyện nào. Bấm “Thêm truyện” để bắt đầu."}</p>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-admin table-stack lg:min-w-[640px]">
            <thead>
              <tr>
                <th>Truyện</th>
                <th>Tình trạng</th>
                <th className="!text-right">Chương</th>
                <th className="!text-right">Lượt đọc</th>
                <th className="!text-right">Cập nhật</th>
                <th className="w-32" />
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
                        {s.pinnedAt && (
                          <span className="ml-2 inline-flex items-center gap-0.5 rounded-sm bg-son px-1.5 py-0.5 align-middle text-[10px] font-semibold tracking-wider text-gold-light">
                            <Pin size={10} /> ĐỀ CỬ
                          </span>
                        )}
                        <p className="truncate text-xs text-ink-soft">{s.author || `/truyen/${s.slug}`}</p>
                      </div>
                    </div>
                  </td>
                  <td data-label="Tình trạng">
                    <StatusBadge status={s.status} />
                  </td>
                  <td data-label="Chương" className="text-right tabular-nums">{s._count.chapters}</td>
                  <td data-label="Lượt đọc" className="text-right tabular-nums">{s.views.toLocaleString("vi-VN")}</td>
                  <td data-label="Cập nhật" className="text-right text-ink-soft">{s.updatedAt.toLocaleDateString("vi-VN")}</td>
                  <td className="stack-actions">
                    <div className="flex justify-end gap-1">
                      <form action={togglePin}>
                        <input type="hidden" name="id" value={s.id} />
                        <button
                          className={`icon-btn ${s.pinnedAt ? "!text-son" : ""}`}
                          title={s.pinnedAt ? "Bỏ ghim đề cử" : "Ghim đề cử"}
                          aria-label={s.pinnedAt ? `Bỏ ghim ${s.title}` : `Ghim ${s.title} lên đề cử`}
                        >
                          {s.pinnedAt ? <PinOff size={16} /> : <Pin size={16} />}
                        </button>
                      </form>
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

      <Pagination className="mt-4" page={page} totalPages={pages} href={href} />
    </div>
  );
}
