import Link from "next/link";
import { Lock, LockOpen, Search, Users } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/PageHeader";
import { Seal } from "@/components/Seal";
import { toggleUserLock } from "@/app/admin/actions";

const PAGE_SIZE = 30;
const FILTERS = [
  { id: "", label: "Tất cả" },
  { id: "khoa", label: "Đang khóa" },
  { id: "chua-xac-minh", label: "Chưa xác minh" },
] as const;

const dateFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short" });

export default async function AdminReaders({ searchParams }: PageProps<"/admin/doc-gia">) {
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim();
  const loc = String(sp.loc ?? "");
  const page = Math.max(1, Number(sp.trang) || 1);

  const where: Prisma.UserWhereInput = {
    ...(q && {
      OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q.toLowerCase() } }],
    }),
    ...(loc === "khoa" && { lockedAt: { not: null } }),
    ...(loc === "chua-xac-minh" && { emailVerifiedAt: null }),
  };

  const [total, users, verifiedCount, lockedCount] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        emailVerifiedAt: true,
        lockedAt: true,
        _count: { select: { comments: true, ratings: true } },
      },
    }),
    prisma.user.count({ where: { emailVerifiedAt: { not: null } } }),
    prisma.user.count({ where: { lockedAt: { not: null } } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const href = (p: { q?: string; loc?: string; trang?: number }) => {
    const params = new URLSearchParams();
    const nq = p.q ?? q;
    const nl = p.loc ?? loc;
    if (nq) params.set("q", nq);
    if (nl) params.set("loc", nl);
    if (p.trang && p.trang > 1) params.set("trang", String(p.trang));
    const s = params.toString();
    return `/admin/doc-gia${s ? `?${s}` : ""}`;
  };

  return (
    <div>
      <PageHeader
        icon={Users}
        title="Độc giả"
        description={`${verifiedCount} tài khoản đã xác minh${lockedCount ? ` · ${lockedCount} đang khóa` : ""}`}
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <form className="relative w-full max-w-sm">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
          <input name="q" defaultValue={q} placeholder="Tìm theo tên hoặc email…" className="input !pl-9" aria-label="Tìm độc giả" />
          {loc && <input type="hidden" name="loc" value={loc} />}
        </form>
        <nav className="flex gap-1 text-sm" aria-label="Lọc độc giả">
          {FILTERS.map((f) => (
            <Link
              key={f.id}
              href={href({ loc: f.id, trang: 1 })}
              aria-current={loc === f.id ? "page" : undefined}
              className={`rounded-sm border px-3 py-1.5 ${
                loc === f.id ? "border-son bg-son text-gold-light" : "border-gold/50 hover:border-son"
              }`}
            >
              {f.label}
            </Link>
          ))}
        </nav>
      </div>

      {users.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-10 text-center text-ink-soft">
          <Seal size={48} char="人" />
          <p>{q || loc ? "Không có độc giả nào khớp." : "Chưa có độc giả nào đăng ký."}</p>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-admin min-w-[720px]">
            <thead>
              <tr>
                <th>Độc giả</th>
                <th>Trạng thái</th>
                <th className="!text-right">Bình luận</th>
                <th className="!text-right">Chấm sao</th>
                <th className="!text-right">Ngày tạo</th>
                <th className="w-28" />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className={u.lockedAt ? "opacity-70" : undefined}>
                  <td>
                    <p className="font-semibold text-ink">{u.name}</p>
                    <p className="text-xs text-ink-soft">{u.email}</p>
                  </td>
                  <td>
                    {u.lockedAt ? (
                      <span className="rounded-sm bg-son px-2 py-0.5 text-xs font-semibold text-gold-light">Đã khóa</span>
                    ) : u.emailVerifiedAt ? (
                      <span className="rounded-sm bg-jade/15 px-2 py-0.5 text-xs font-semibold text-jade">Đã xác minh</span>
                    ) : (
                      <span className="rounded-sm bg-gold/20 px-2 py-0.5 text-xs font-semibold text-gold-dark">Chưa xác minh</span>
                    )}
                  </td>
                  <td className="text-right tabular-nums">{u._count.comments}</td>
                  <td className="text-right tabular-nums">{u._count.ratings}</td>
                  <td className="text-right text-ink-soft">{dateFmt.format(u.createdAt)}</td>
                  <td>
                    <form action={toggleUserLock} className="flex justify-end">
                      <input type="hidden" name="id" value={u.id} />
                      <button
                        className={`btn-ghost !px-2.5 !py-1 text-xs ${u.lockedAt ? "" : "!text-son"}`}
                        title={u.lockedAt ? "Mở khóa" : "Khóa: không bình luận, chấm sao được và bị đăng xuất"}
                      >
                        {u.lockedAt ? (
                          <>
                            <LockOpen size={14} /> Mở khóa
                          </>
                        ) : (
                          <>
                            <Lock size={14} /> Khóa
                          </>
                        )}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
