import Link from "next/link";
import { Eye, EyeOff, Lock, LockOpen, MessageSquare, Search, X } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { chapterPath } from "@/lib/text";
import { PageHeader } from "@/components/admin/PageHeader";
import { Seal } from "@/components/Seal";
import { toggleCommentHidden, toggleUserLock } from "@/app/admin/actions";

const PAGE_SIZE = 30;
const FILTERS = [
  { id: "", label: "Tất cả" },
  { id: "hien", label: "Đang hiện" },
  { id: "an", label: "Đã ẩn" },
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
  const page = Math.max(1, Number(sp.trang) || 1);

  const where: Prisma.CommentWhereInput = {
    ...(cur.truyen && { storyId: cur.truyen }),
    ...(cur.nguoi && { userId: cur.nguoi }),
    ...(cur.q && {
      user: { OR: [{ name: { contains: cur.q, mode: "insensitive" } }, { email: { contains: cur.q.toLowerCase() } }] },
    }),
    ...(cur.loc === "hien" && { hiddenAt: null, deletedAt: null }),
    ...(cur.loc === "an" && { hiddenAt: { not: null } }),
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
        <nav className="flex gap-1 text-sm" aria-label="Lọc trạng thái">
          {FILTERS.map((f) => (
            <Link
              key={f.id}
              href={href({ loc: f.id })}
              aria-current={cur.loc === f.id ? "page" : undefined}
              className={`rounded-sm border px-3 py-1.5 ${cur.loc === f.id ? "border-son bg-son text-gold-light" : "border-gold/50 hover:border-son"}`}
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
        <ul className="space-y-3">
          {comments.map((c) => {
            const place = c.chapter ? `Chương ${c.chapter.number}` : "Trang truyện";
            const url = `${c.chapter ? chapterPath(c.story.slug, c.chapter.number) : `/truyen/${c.story.slug}`}#binh-luan`;
            return (
              <li key={c.id} className={`card p-4 ${c.hiddenAt || c.deletedAt ? "opacity-70" : ""}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 text-sm">
                    <Link href={href({ nguoi: c.user.id })} className="font-semibold text-ink hover:text-son">
                      {c.user.name}
                    </Link>
                    <span className="text-ink-soft"> · {c.user.email}</span>
                    {c.user.lockedAt && (
                      <span className="ml-2 rounded-sm bg-son px-1.5 py-0.5 text-[11px] font-semibold text-gold-light">Đã khóa</span>
                    )}
                    <p className="text-xs text-ink-soft">
                      {timeFmt.format(c.createdAt)} ·{" "}
                      <Link href={href({ truyen: c.story.id })} className="hover:text-son">
                        {c.story.title}
                      </Link>{" "}
                      ·{" "}
                      <a href={url} target="_blank" rel="noreferrer" className="hover:text-son">
                        {place} ↗
                      </a>
                      {c.parentId && " · câu trả lời"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {c.hiddenAt && <span className="rounded-sm bg-son/15 px-2 py-0.5 text-xs font-semibold text-son">Đã ẩn</span>}
                    {c.deletedAt && (
                      <span className="rounded-sm bg-ink-soft/15 px-2 py-0.5 text-xs font-semibold text-ink-soft">Người viết đã xóa</span>
                    )}
                  </div>
                </div>
                <p className="mt-2 whitespace-pre-line break-words font-serif text-[15px] leading-relaxed">{c.content}</p>
                <div className="mt-3 flex flex-wrap justify-end gap-2">
                  <form action={toggleCommentHidden}>
                    <input type="hidden" name="id" value={c.id} />
                    <button className="btn-ghost !px-2.5 !py-1 text-xs">
                      {c.hiddenAt ? (
                        <>
                          <Eye size={14} /> Hiện lại
                        </>
                      ) : (
                        <>
                          <EyeOff size={14} /> Ẩn
                        </>
                      )}
                    </button>
                  </form>
                  <form action={toggleUserLock}>
                    <input type="hidden" name="id" value={c.user.id} />
                    <button
                      className={`btn-ghost !px-2.5 !py-1 text-xs ${c.user.lockedAt ? "" : "!text-son"}`}
                      title={c.user.lockedAt ? "Mở khóa người viết" : "Khóa người viết: không bình luận, chấm sao được và bị đăng xuất"}
                    >
                      {c.user.lockedAt ? (
                        <>
                          <LockOpen size={14} /> Mở khóa người viết
                        </>
                      ) : (
                        <>
                          <Lock size={14} /> Khóa người viết
                        </>
                      )}
                    </button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 && (
        <nav className="mt-4 flex items-center justify-center gap-2 text-sm" aria-label="Phân trang">
          {page > 1 && (
            <Link href={href({ trang: page - 1 })} className="btn-ghost !py-1">
              ‹ Trước
            </Link>
          )}
          <span className="text-ink-soft">
            Trang {page}/{pages}
          </span>
          {page < pages && (
            <Link href={href({ trang: page + 1 })} className="btn-ghost !py-1">
              Sau ›
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
