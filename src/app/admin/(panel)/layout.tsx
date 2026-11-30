import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, LogOut, UserRound } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { Seal } from "@/components/Seal";
import { AdminNav } from "@/components/admin/AdminNav";
import { PostReminder } from "@/components/admin/PostReminder";
import { prisma } from "@/lib/prisma";
import { PLATFORMS } from "@/lib/schedule";
import { logout } from "@/app/admin/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Quản trị", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  const now = new Date();
  const [dueCount, upcoming, reportCount] = await Promise.all([
    prisma.postSchedule.count({ where: { postedAt: null, scheduledAt: { lte: now } } }),
    prisma.postSchedule.findMany({
      where: { postedAt: null, scheduledAt: { gt: now, lte: new Date(now.getTime() + 86_400_000) } },
      select: { id: true, platform: true, scheduledAt: true, story: { select: { title: true } } },
    }),
    prisma.chapterReport.count({ where: { status: "OPEN" } }),
  ]);
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="relative bg-gradient-to-b from-son-dark to-son-deep text-gold-light md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0">
        <div className="pattern-clouds absolute inset-0" aria-hidden />
        <div className="relative flex h-full flex-col gap-4 p-4 md:p-5">
          <div className="flex items-center justify-between gap-3">
            <Link href="/admin" className="flex items-center gap-3 rounded-lg md:pb-5">
              <Seal size={40} />
              <span className="leading-tight">
                <span className="block font-serif text-lg font-bold text-paper-3">Mộng Linh Các</span>
                <span className="block text-[11px] tracking-[0.25em] text-gold">QUẢN TRỊ</span>
              </span>
            </Link>
            <div className="flex gap-1 md:hidden">
              <Link href="/" target="_blank" className="icon-btn text-gold-light/80" aria-label="Xem web">
                <ExternalLink size={18} />
              </Link>
              <form action={logout}>
                <button className="icon-btn text-gold-light/80" aria-label="Đăng xuất">
                  <LogOut size={18} />
                </button>
              </form>
            </div>
          </div>
          <div className="pattern-meander -mx-5 hidden opacity-60 md:block" aria-hidden />

          <AdminNav dueCount={dueCount} reportCount={reportCount} />

          <div className="mt-auto hidden space-y-1 border-t border-gold/25 pt-4 md:block">
            <Link
              href="/"
              target="_blank"
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gold-light/70 hover:bg-son-deep/50 hover:text-gold-light"
            >
              <ExternalLink size={18} strokeWidth={1.8} />
              Xem web
            </Link>
            <form action={logout}>
              <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gold-light/70 hover:bg-son-deep/50 hover:text-gold-light">
                <LogOut size={18} strokeWidth={1.8} />
                Đăng xuất
              </button>
            </form>
            <div className="mt-3 flex items-center gap-3 rounded-lg bg-son-deep/50 px-3 py-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-full border border-gold/50 bg-son text-gold-light">
                <UserRound size={16} />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-sm font-semibold text-paper-3">{session.username}</span>
                <span className="block text-xs text-gold/80">Chủ web</span>
              </span>
            </div>
          </div>

        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
      <PostReminder
        dueCount={dueCount}
        upcoming={upcoming.map((p) => ({
          id: p.id,
          title: p.story?.title ?? "Bài đăng chung",
          platform: PLATFORMS[p.platform].label,
          at: p.scheduledAt.toISOString(),
        }))}
      />
    </div>
  );
}
