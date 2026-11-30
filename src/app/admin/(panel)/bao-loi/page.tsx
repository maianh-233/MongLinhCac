import Link from "next/link";
import { Check, Flag, PenLine, RotateCcw, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { chapterPath } from "@/lib/text";
import { REPORT_REASONS } from "@/lib/reports";
import { PageHeader } from "@/components/admin/PageHeader";
import { Seal } from "@/components/Seal";
import { toggleReportResolved } from "@/app/admin/actions";

const PAGE_SIZE = 30;
const TABS = [
  { id: "", label: "Chưa xử lý", status: "OPEN" },
  { id: "da-xu-ly", label: "Đã xử lý", status: "RESOLVED" },
] as const;

const timeFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" });

export default async function AdminReports({ searchParams }: PageProps<"/admin/bao-loi">) {
  const sp = await searchParams;
  const tab = TABS.find((t) => t.id === sp.tab) ?? TABS[0];
  const page = Math.max(1, Number(sp.trang) || 1);
  const where = { status: tab.status };

  const [total, openTotal, reports] = await Promise.all([
    prisma.chapterReport.count({ where }),
    prisma.chapterReport.count({ where: { status: "OPEN" } }),
    prisma.chapterReport.findMany({
      where,
      // chưa xử lý: cũ nhất lên đầu để xử lý lần lượt; đã xử lý: mới xử lý lên đầu
      orderBy: tab.status === "OPEN" ? { id: "asc" } : { resolvedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        reason: true,
        note: true,
        createdAt: true,
        resolvedAt: true,
        user: { select: { name: true } },
        chapter: {
          select: { id: true, number: true, title: true, story: { select: { id: true, title: true, slug: true } } },
        },
      },
    }),
  ]);
  // Số người đang báo (chưa xử lý) cho mỗi chương trong trang này
  const perChapter = new Map(
    (
      await prisma.chapterReport.groupBy({
        by: ["chapterId"],
        where: { status: "OPEN", chapterId: { in: [...new Set(reports.map((r) => r.chapter.id))] } },
        _count: true,
      })
    ).map((g) => [g.chapterId, g._count]),
  );
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (p: { tab?: string; trang?: number }) => {
    const params = new URLSearchParams();
    const t = p.tab ?? tab.id;
    if (t) params.set("tab", t);
    if (p.trang && p.trang > 1) params.set("trang", String(p.trang));
    const s = params.toString();
    return `/admin/bao-loi${s ? `?${s}` : ""}`;
  };

  return (
    <div>
      <PageHeader
        icon={Flag}
        title="Báo lỗi chương"
        description={openTotal ? `${openTotal} báo lỗi đang chờ xử lý` : "Không có báo lỗi nào đang chờ."}
      />

      <nav className="mb-4 flex gap-1 text-sm" aria-label="Trạng thái">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={href({ tab: t.id, trang: 1 })}
            aria-current={tab.id === t.id ? "page" : undefined}
            className={`rounded-sm border px-3 py-1.5 ${tab.id === t.id ? "border-son bg-son text-gold-light" : "border-gold/50 hover:border-son"}`}
          >
            {t.label}
            {t.status === "OPEN" && openTotal > 0 && <span className="ml-1.5 font-semibold">({openTotal})</span>}
          </Link>
        ))}
      </nav>

      {reports.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-10 text-center text-ink-soft">
          <Seal size={48} char="安" />
          <p>{tab.status === "OPEN" ? "Không có báo lỗi nào cần xử lý." : "Chưa có báo lỗi nào được xử lý."}</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {reports.map((r) => {
            const ch = r.chapter;
            const same = perChapter.get(ch.id) ?? 0;
            return (
              <li key={r.id} className="card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {ch.story.title} ·{" "}
                      <a href={chapterPath(ch.story.slug, ch.number)} target="_blank" rel="noreferrer" className="text-son hover:underline">
                        Chương {ch.number}
                        {ch.title && `: ${ch.title}`} ↗
                      </a>
                    </p>
                    <p className="mt-0.5 text-xs text-ink-soft">
                      {r.user ? r.user.name : "Khách"} · {timeFmt.format(r.createdAt)}
                      {r.resolvedAt && ` · xử lý lúc ${timeFmt.format(r.resolvedAt)}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-sm bg-son/10 px-2 py-0.5 text-xs font-semibold text-son-dark">{REPORT_REASONS[r.reason]}</span>
                    {same > 1 && (
                      <span
                        className="flex items-center gap-1 rounded-sm bg-gold/20 px-2 py-0.5 text-xs font-semibold text-gold-dark"
                        title="Số báo lỗi chưa xử lý của chương này"
                      >
                        <Users size={12} /> {same} người báo
                      </span>
                    )}
                  </div>
                </div>
                {r.note && <p className="mt-2 whitespace-pre-line break-words rounded-sm bg-paper/60 px-3 py-2 text-sm">{r.note}</p>}
                <div className="mt-3 flex flex-wrap justify-end gap-2">
                  <Link href={`/admin/truyen/${ch.story.id}/chuong/${ch.id}`} className="btn-ghost !px-2.5 !py-1 text-xs">
                    <PenLine size={14} /> Sửa chương
                  </Link>
                  <form action={toggleReportResolved}>
                    <input type="hidden" name="id" value={r.id} />
                    {r.resolvedAt ? (
                      <button className="btn-ghost !px-2.5 !py-1 text-xs">
                        <RotateCcw size={14} /> Mở lại
                      </button>
                    ) : (
                      <button className="btn-son !px-2.5 !py-1 text-xs">
                        <Check size={14} /> Đã xử lý
                      </button>
                    )}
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
