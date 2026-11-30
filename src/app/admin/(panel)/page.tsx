import Link from "next/link";
import { AlertTriangle, BookOpen, CalendarClock, Eye, FileText, Flag, LayoutDashboard, MessageSquare, MousePointerClick, Plus, TrendingUp } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { vnDate } from "@/lib/text";
import { PageHeader } from "@/components/admin/PageHeader";
import { ViewsChart } from "@/components/admin/ViewsChart";
import { PlatformIcon } from "@/components/admin/PlatformBadge";
import { PLATFORMS, formatVnDateTime } from "@/lib/schedule";
import { REPORT_REASONS } from "@/lib/reports";

/** Thời điểm hiện tại (trang luôn render lại mỗi lần mở) */
function currentTime() {
  return Date.now();
}

function daysAgo(n: number) {
  return vnDate(new Date(Date.now() - n * 86_400_000));
}

const commentTimeFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", timeStyle: "short", dateStyle: "short" });

export default async function Dashboard() {
  // 0 giờ hôm nay theo giờ Việt Nam
  const todayStart = new Date(`${vnDate()}T00:00:00+07:00`);
  const [storyCount, chapterCount, viewSum, clickSum, activeLinks, settings, recent, topStories, nextPosts, commentsToday, latestComments, openReports, latestReports] = await Promise.all([
    prisma.story.count(),
    prisma.chapter.count(),
    prisma.story.aggregate({ _sum: { views: true } }),
    prisma.affiliateLink.aggregate({ _sum: { clicks: true } }),
    prisma.affiliateLink.count({ where: { active: true } }),
    getSettings(),
    prisma.dailyStat.findMany({ where: { date: { gte: daysAgo(29) } }, orderBy: { date: "desc" } }),
    prisma.story.findMany({ orderBy: { views: "desc" }, take: 5, select: { id: true, title: true, views: true } }),
    prisma.postSchedule.findMany({
      where: { postedAt: null },
      orderBy: { scheduledAt: "asc" },
      take: 4,
      select: { id: true, platform: true, scheduledAt: true, story: { select: { title: true } } },
    }),
    prisma.comment.count({ where: { createdAt: { gte: todayStart } } }),
    prisma.comment.findMany({
      orderBy: { id: "desc" },
      take: 5,
      select: {
        id: true,
        content: true,
        createdAt: true,
        hiddenAt: true,
        deletedAt: true,
        removedAt: true,
        user: { select: { name: true } },
        story: { select: { title: true } },
        chapter: { select: { number: true } },
      },
    }),
    prisma.chapterReport.count({ where: { status: "OPEN" } }),
    prisma.chapterReport.findMany({
      where: { status: "OPEN" },
      orderBy: { id: "desc" },
      take: 5,
      select: {
        id: true,
        reason: true,
        note: true,
        createdAt: true,
        chapter: { select: { id: true, number: true, story: { select: { id: true, title: true } } } },
      },
    }),
  ]);
  const nowMs = currentTime();

  const byDate = new Map(recent.map((r) => [r.date, r]));
  const last14 = Array.from({ length: 14 }, (_, i) => {
    const date = daysAgo(13 - i);
    const r = byDate.get(date);
    return { date, views: r?.views ?? 0, clicks: r?.clicks ?? 0 };
  });

  const sumSince = (days: number) => {
    const from = daysAgo(days - 1);
    return recent
      .filter((r) => r.date >= from)
      .reduce((a, r) => ({ views: a.views + r.views, clicks: a.clicks + r.clicks }), { views: 0, clicks: 0 });
  };
  const periods = [
    { label: "Hôm nay", ...sumSince(1) },
    { label: "7 ngày qua", ...sumSince(7) },
    { label: "30 ngày qua", ...sumSince(30) },
  ];

  const cards = [
    { label: "Truyện", value: storyCount, icon: BookOpen },
    { label: "Chương", value: chapterCount, icon: FileText },
    { label: "Tổng lượt đọc", value: viewSum._sum.views ?? 0, icon: Eye },
    { label: "Tổng lượt bấm link", value: clickSum._sum.clicks ?? 0, icon: MousePointerClick },
  ];
  const maxTop = Math.max(1, ...topStories.map((s) => s.views));

  return (
    <div className="space-y-6">
      <PageHeader
        icon={LayoutDashboard}
        title="Tổng quan"
        description="Tình hình đọc truyện và lượt bấm link Shopee."
        actions={
          <Link href="/admin/truyen/moi" className="btn-son">
            <Plus size={18} /> Thêm truyện
          </Link>
        }
      />

      {settings.gateEnabled && activeLinks === 0 && (
        <div className="card flex items-center gap-3 border-son/40 bg-son/5 px-4 py-3 text-sm text-son-dark">
          <AlertTriangle size={20} className="shrink-0" />
          <p>
            Chưa có link Shopee nào đang bật, nên độc giả đọc mà không cần bấm link.{" "}
            <Link href="/admin/links" className="font-semibold underline">
              Thêm link ngay
            </Link>
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="card relative overflow-hidden p-5">
            <div className="pattern-meander absolute inset-x-0 top-0 h-[6px] bg-son opacity-80" style={{ backgroundSize: "12px 6px" }} aria-hidden />
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-ink-soft">{label}</p>
                <p className="mt-1 font-serif text-3xl font-bold tabular-nums text-son-dark">{value.toLocaleString("vi-VN")}</p>
              </div>
              <span className="grid h-11 w-11 shrink-0 -rotate-3 place-items-center rounded-lg border border-gold/60 bg-son text-gold-light shadow-[inset_0_0_0_2px_rgba(107,15,19,0.5)]">
                <Icon size={20} strokeWidth={1.8} />
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <section className="card p-5">
          <div className="mb-5 flex items-center gap-2">
            <TrendingUp size={18} className="text-son" />
            <h2 className="font-serif text-lg font-bold text-son-dark">Lượt đọc 14 ngày qua</h2>
          </div>
          <ViewsChart days={last14} />
        </section>

        <section className="card p-5">
          <h2 className="mb-4 font-serif text-lg font-bold text-son-dark">Theo khoảng thời gian</h2>
          <ul className="space-y-3">
            {periods.map((p) => (
              <li key={p.label} className="rounded-lg border border-gold/30 bg-paper/50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{p.label}</p>
                <div className="mt-1.5 flex items-center gap-4 text-sm">
                  <span className="flex items-center gap-1.5">
                    <Eye size={15} className="text-ink-soft" />
                    <strong className="tabular-nums">{p.views.toLocaleString("vi-VN")}</strong> đọc
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MousePointerClick size={15} className="text-ink-soft" />
                    <strong className="tabular-nums">{p.clicks.toLocaleString("vi-VN")}</strong> bấm
                  </span>
                  <span className="ml-auto text-xs text-ink-soft">
                    {p.views ? `${Math.round((p.clicks / p.views) * 100)}% bấm` : "–"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-son-dark">
            <CalendarClock size={18} className="text-son" /> Lịch đăng sắp tới
          </h2>
          <Link href="/admin/lich-dang" className="text-sm font-medium text-son hover:underline">
            Xem tất cả ›
          </Link>
        </div>
        {nextPosts.length === 0 ? (
          <p className="text-sm text-ink-soft">
            Chưa có lịch đăng.{" "}
            <Link href="/admin/lich-dang/moi" className="font-semibold text-son underline">
              Tạo lịch đầu tiên
            </Link>
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {nextPosts.map((p) => {
              const due = p.scheduledAt.getTime() <= nowMs;
              return (
                <li key={p.id}>
                  <Link
                    href="/admin/lich-dang"
                    className={`flex items-center gap-3 rounded-lg border p-3 hover:border-son ${due ? "border-son/60 bg-son/5" : "border-gold/40"}`}
                  >
                    <PlatformIcon platform={p.platform} size={34} />
                    <span className="min-w-0 text-sm leading-tight">
                      <span className="block truncate font-semibold">{p.story?.title ?? "Bài đăng chung"}</span>
                      <span className={`block text-xs ${due ? "font-semibold text-son" : "text-ink-soft"}`}>
                        {due ? "Đến hạn · " : ""}
                        {PLATFORMS[p.platform].label} · {formatVnDateTime(p.scheduledAt)}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {openReports > 0 && (
        <section className="card border-son/40 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-son-dark">
              <Flag size={18} className="text-son" /> Báo lỗi mới
              <span className="rounded-full bg-son px-2 py-0.5 font-sans text-xs font-semibold text-gold-light">
                {openReports} chưa xử lý
              </span>
            </h2>
            <Link href="/admin/bao-loi" className="text-sm font-medium text-son hover:underline">
              Xem tất cả ›
            </Link>
          </div>
          <ul className="divide-y divide-gold/30">
            {latestReports.map((r) => (
              <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-2.5 text-sm">
                <span className="min-w-0">
                  <Link href={`/admin/truyen/${r.chapter.story.id}/chuong/${r.chapter.id}`} className="font-semibold hover:text-son">
                    {r.chapter.story.title} · Chương {r.chapter.number}
                  </Link>
                  <span className="text-ink-soft">
                    {" · "}
                    {REPORT_REASONS[r.reason]}
                    {r.note && `: ${r.note.length > 80 ? `${r.note.slice(0, 80)}…` : r.note}`}
                  </span>
                </span>
                <span className="shrink-0 text-xs text-ink-soft">{commentTimeFmt.format(r.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-son-dark">
            <MessageSquare size={18} className="text-son" /> Bình luận mới
            <span className="rounded-full bg-gold/20 px-2 py-0.5 font-sans text-xs font-semibold text-gold-dark">
              Hôm nay: {commentsToday.toLocaleString("vi-VN")}
            </span>
          </h2>
          <Link href="/admin/binh-luan" className="text-sm font-medium text-son hover:underline">
            Xem tất cả ›
          </Link>
        </div>
        {latestComments.length === 0 ? (
          <p className="text-sm text-ink-soft">Chưa có bình luận nào.</p>
        ) : (
          <ul className="divide-y divide-gold/30">
            {latestComments.map((c) => (
              <li key={c.id} className={`py-2.5 text-sm ${c.hiddenAt || c.deletedAt || c.removedAt ? "opacity-60" : ""}`}>
                <p className="text-xs text-ink-soft">
                  <strong className="text-ink">{c.user.name}</strong> · {c.story.title}
                  {c.chapter ? ` · Chương ${c.chapter.number}` : ""} · {commentTimeFmt.format(c.createdAt)}
                  {c.removedAt ? " · admin đã xóa" : c.hiddenAt ? " · đã ẩn" : c.deletedAt ? " · người viết đã xóa" : ""}
                </p>
                <p className="mt-0.5 line-clamp-2 break-words">{c.content}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 font-serif text-lg font-bold text-son-dark">Truyện được đọc nhiều</h2>
          {topStories.length === 0 ? (
            <p className="text-sm text-ink-soft">Chưa có truyện.</p>
          ) : (
            <ol className="space-y-3">
              {topStories.map((s, i) => (
                <li key={s.id} className="flex items-center gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-paper-2 font-serif text-sm font-bold text-son-dark">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <Link href={`/admin/truyen/${s.id}`} className="truncate font-medium hover:text-son">
                        {s.title}
                      </Link>
                      <span className="shrink-0 tabular-nums text-ink-soft">{s.views.toLocaleString("vi-VN")}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-paper-2">
                      <div className="h-full rounded-full bg-son" style={{ width: `${(s.views / maxTop) * 100}%` }} />
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="card overflow-hidden">
          <h2 className="px-5 pb-3 pt-5 font-serif text-lg font-bold text-son-dark">Chi tiết từng ngày</h2>
          {recent.length === 0 ? (
            <p className="px-5 pb-5 text-sm text-ink-soft">Chưa có dữ liệu.</p>
          ) : (
            <div className="max-h-72 overflow-y-auto">
              <table className="table-admin">
                <thead className="sticky top-0">
                  <tr>
                    <th>Ngày</th>
                    <th className="!text-right">Lượt đọc</th>
                    <th className="!text-right">Bấm link</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {recent.map((r) => (
                    <tr key={r.date}>
                      <td>{r.date.split("-").reverse().join("/")}</td>
                      <td className="text-right">{r.views.toLocaleString("vi-VN")}</td>
                      <td className="text-right">{r.clicks.toLocaleString("vi-VN")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
