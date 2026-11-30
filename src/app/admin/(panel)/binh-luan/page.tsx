import Link from "next/link";
import { MessageSquare, Search, X } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { chapterPath } from "@/lib/text";
import { PageHeader } from "@/components/admin/PageHeader";
import { Seal } from "@/components/Seal";
import { CommentModeration, type ModerationComment } from "@/components/admin/CommentModeration";
import { Pagination, parsePage } from "@/components/Pagination";
import { isRemoveReason } from "@/lib/comment-reasons";

const PAGE_SIZE = 30;
const FILTERS = [
  { id: "", label: "Tất cả" },
  { id: "hien", label: "Đang hiện" },
  { id: "an", label: "Đã ẩn" },
  { id: "xoa", label: "Đã xóa" },
] as const;

const timeFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" });

type Query = { truyen: number; nguoi: number; q: string; loc: string; trang?: number };

export default async function AdminComments({ searchParams }: PageProps<"/admin/binh-luan">) {
  const sp = await searchParams;
  const cur: Query = {
    truyen: Number(sp.truyen) || 0,
    nguoi: Number(sp.nguoi) || 0,
    q: String(sp.q ?? "").trim(),
    loc: String(sp.loc ?? ""),
  };
  const page = parsePage(sp.trang);

  const where: Prisma.CommentWhereInput = {
    ...(cur.truyen && { storyId: cur.truyen }),
    ...(cur.nguoi && { userId: cur.nguoi }),
    ...(cur.q && {
      user: { OR: [{ name: { contains: cur.q, mode: "insensitive" } }, { email: { contains: cur.q.toLowerCase() } }] },
    }),
    ...(cur.loc === "hien" && { hiddenAt: null, deletedAt: null, removedAt: null }),
    ...(cur.loc === "an" && { hiddenAt: { not: null }, removedAt: null }),
    ...(cur.loc === "xoa" && { removedAt: { not: null } }),
  };

  const [total, comments, stories, filterUser] = await Promise.all([
    prisma.comment.count({ where }),
    prisma.comment.findMany({
      where,
      orderBy: { id: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        content: true,
        createdAt: true,
        hiddenAt: true,
        deletedAt: true,
        removedAt: true,
        removedReason: true,
        parentId: true,
        story: { select: { id: true, title: true, slug: true } },
        chapter: { select: { number: true } },
        user: { select: { id: true, name: true, email: true, lockedAt: true } },
      },
    }),
    prisma.story.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true } }),
    cur.nguoi ? prisma.user.findUnique({ where: { id: cur.nguoi }, select: { name: true } }) : null,
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  /** Link giữ nguyên bộ lọc hiện tại, chỉ đổi những gì truyền vào (0 / "" = bỏ lọc đó) */
  const href = (p: Partial<Query>) => {
    const v = { ...cur, trang: 1, ...p };
    const params = new URLSearchParams();
    if (v.truyen) params.set("truyen", String(v.truyen));
    if (v.nguoi) params.set("nguoi", String(v.nguoi));
    if (v.q) params.set("q", v.q);
    if (v.loc) params.set("loc", v.loc);
    if (v.trang > 1) params.set("trang", String(v.trang));
    const s = params.toString();
    return `/admin/binh-luan${s ? `?${s}` : ""}`;
  };
  const filtered = !!(cur.truyen || cur.nguoi || cur.q || cur.loc);

  const items: ModerationComment[] = comments.map((c) => ({
    id: c.id,
    content: c.content,
    time: timeFmt.format(c.createdAt),
    isReply: c.parentId !== null,
    hidden: !!c.hiddenAt,
    deletedByUser: !!c.deletedAt,
    removedReason: c.removedAt ? (isRemoveReason(c.removedReason) ? c.removedReason : "other") : null,
    storyTitle: c.story.title,
    place: c.chapter ? `Chương ${c.chapter.number}` : "Trang truyện",
    url: `${c.chapter ? chapterPath(c.story.slug, c.chapter.number) : `/truyen/${c.story.slug}`}#binh-luan`,
    storyFilterHref: href({ truyen: c.story.id }),
    userFilterHref: href({ nguoi: c.user.id }),
    user: { id: c.user.id, name: c.user.name, email: c.user.email, locked: !!c.user.lockedAt },
  }));

  return (
    <div>
      <PageHeader icon={MessageSquare} title="Bình luận" description={`${total.toLocaleString("vi-VN")} bình luận${filtered ? " khớp bộ lọc" : ""}`} />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <form className="flex w-full flex-wrap gap-2 lg:w-auto">
          <select name="truyen" defaultValue={cur.truyen || ""} className="input !w-auto max-w-64" aria-label="Lọc theo truyện">
            <option value="">Mọi truyện</option>
            {stories.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
          <div className="relative min-w-52 flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
            <input name="q" defaultValue={cur.q} placeholder="Tên hoặc email độc giả…" className="input !pl-9" aria-label="Lọc theo độc giả" />
          </div>
          {cur.nguoi > 0 && <input type="hidden" name="nguoi" value={cur.nguoi} />}
          {cur.loc && <input type="hidden" name="loc" value={cur.loc} />}
          <button className="btn-ghost">Lọc</button>
        </form>
        <nav className="flex flex-wrap gap-1 text-sm" aria-label="Lọc trạng thái">
          {FILTERS.map((f) => (
            <Link
              key={f.id}
              href={href({ loc: f.id })}
              aria-current={cur.loc === f.id ? "page" : undefined}
              className={`rounded-sm border px-3 py-2 ${cur.loc === f.id ? "border-son bg-son text-gold-light" : "border-gold/50 hover:border-son"}`}
            >
              {f.label}
            </Link>
          ))}
        </nav>
      </div>

      {filterUser && (
        <p className="mb-4 flex items-center gap-2 text-sm">
          Đang xem bình luận của <strong>{filterUser.name}</strong>
          <Link href={href({ nguoi: 0 })} className="icon-btn" aria-label="Bỏ lọc độc giả">
            <X size={14} />
          </Link>
        </p>
      )}

      {comments.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-10 text-center text-ink-soft">
          <Seal size={48} char="言" />
          <p>{filtered ? "Không có bình luận nào khớp." : "Chưa có bình luận nào."}</p>
        </div>
      ) : (
        <CommentModeration comments={items} />
      )}

      <Pagination className="mt-4" page={page} totalPages={pages} href={(p) => href({ trang: p })} />
    </div>
  );
}
