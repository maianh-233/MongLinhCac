import Link from "next/link";
import { CalendarClock, CheckCircle2, Clock, ExternalLink, Pencil, Plus, Repeat, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PLATFORMS, REPEAT_LABEL, formatVnDateTime } from "@/lib/schedule";
import { PageHeader } from "@/components/admin/PageHeader";
import { PlatformIcon } from "@/components/admin/PlatformBadge";
import { CopyButton } from "@/components/admin/CopyButton";
import { ConfirmButton } from "@/components/admin/FormBits";
import { deletePost, markPosted } from "@/app/admin/actions";

type Post = Awaited<ReturnType<typeof load>>["due"][number];

async function load() {
  const now = new Date();
  const include = { story: { select: { title: true } } };
  const [due, upcoming, posted] = await Promise.all([
    prisma.postSchedule.findMany({ where: { postedAt: null, scheduledAt: { lte: now } }, orderBy: { scheduledAt: "asc" }, include }),
    prisma.postSchedule.findMany({ where: { postedAt: null, scheduledAt: { gt: now } }, orderBy: { scheduledAt: "asc" }, include }),
    prisma.postSchedule.findMany({ where: { postedAt: { not: null } }, orderBy: { postedAt: "desc" }, take: 15, include }),
  ]);
  return { due, upcoming, posted };
}

export default async function SchedulePage() {
  const { due, upcoming, posted } = await load();

  return (
    <div className="space-y-8">
      <PageHeader
        icon={CalendarClock}
        title="Lịch đăng văn án"
        description="Nhắc bạn đăng giới thiệu truyện lên Facebook và TikTok để kéo độc giả về web."
        actions={
          <Link href="/admin/lich-dang/moi" className="btn-son">
            <Plus size={18} /> Thêm lịch
          </Link>
        }
      />

      <Section title="Cần đăng ngay" count={due.length} tone="due" empty="Không có bài nào đến hạn. Tốt lắm!">
        {due.map((p) => (
          <PostCard key={p.id} post={p} state="due" />
        ))}
      </Section>

      <Section title="Sắp tới" count={upcoming.length} empty="Chưa có lịch nào. Bấm “Thêm lịch” để lên kế hoạch đăng bài.">
        {upcoming.map((p) => (
          <PostCard key={p.id} post={p} state="upcoming" />
        ))}
      </Section>

      {posted.length > 0 && (
        <Section title="Đã đăng gần đây" count={posted.length}>
          {posted.map((p) => (
            <PostCard key={p.id} post={p} state="posted" />
          ))}
        </Section>
      )}
    </div>
  );
}

function Section(props: { title: string; count: number; tone?: "due"; empty?: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 flex items-center gap-2 font-serif text-lg font-bold text-son-dark">
        {props.title}
        <span
          className={`rounded-full px-2 py-0.5 font-sans text-xs ${
            props.tone === "due" && props.count ? "bg-son text-gold-light" : "bg-paper-2 text-ink-soft"
          }`}
        >
          {props.count}
        </span>
      </h2>
      {props.count === 0 && props.empty ? (
        <p className="card p-5 text-sm text-ink-soft">{props.empty}</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">{props.children}</div>
      )}
    </section>
  );
}

function PostCard({ post, state }: { post: Post; state: "due" | "upcoming" | "posted" }) {
  const platform = PLATFORMS[post.platform];
  return (
    <article className={`card flex min-w-0 flex-col p-4 ${state === "due" ? "border-son/60 ring-1 ring-son/20" : ""} ${state === "posted" ? "opacity-75" : ""}`}>
      <header className="flex items-start gap-3">
        <PlatformIcon platform={post.platform} size={40} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{post.story?.title ?? "Bài đăng chung"}</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-ink-soft">
            <span className={`inline-flex items-center gap-1 ${state === "due" ? "font-semibold text-son" : ""}`}>
              {state === "posted" ? <CheckCircle2 size={13} className="text-jade" /> : <Clock size={13} />}
              {state === "posted" && post.postedAt ? `Đã đăng ${formatVnDateTime(post.postedAt)}` : formatVnDateTime(post.scheduledAt)}
            </span>
            <span>{platform.label}</span>
            {post.repeat !== "NONE" && (
              <span className="inline-flex items-center gap-1">
                <Repeat size={12} /> {REPEAT_LABEL[post.repeat]}
              </span>
            )}
          </p>
          {post.note && <p className="mt-0.5 truncate text-xs text-ink-soft">📍 {post.note}</p>}
        </div>
        {state !== "posted" && (
          <div className="flex shrink-0 gap-0.5">
            <Link href={`/admin/lich-dang/${post.id}`} className="icon-btn" title="Sửa" aria-label="Sửa lịch">
              <Pencil size={15} />
            </Link>
            <form action={deletePost}>
              <input type="hidden" name="id" value={post.id} />
              <ConfirmButton message="Xóa lịch đăng này?" className="icon-btn icon-btn-danger" label="Xóa lịch">
                <Trash2 size={15} />
              </ConfirmButton>
            </form>
          </div>
        )}
      </header>

      {post.caption ? (
        <p className="mt-3 line-clamp-4 whitespace-pre-line rounded-md [overflow-wrap:anywhere] bg-paper/60 p-3 text-sm leading-relaxed text-ink-soft">
          {post.caption}
        </p>
      ) : (
        <p className="mt-3 rounded-md bg-paper/60 p-3 text-sm italic text-ink-soft/70">Chưa có văn án.</p>
      )}

      {state !== "posted" && (
        <footer className="mt-3 flex flex-wrap items-center gap-2">
          <CopyButton text={post.caption} />
          <a href={platform.openUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost !px-3 !py-1.5 text-sm">
            <ExternalLink size={15} /> {platform.openLabel}
          </a>
          <form action={markPosted} className="ml-auto">
            <input type="hidden" name="id" value={post.id} />
            <button className="btn-son !px-3 !py-1.5 text-sm">
              <CheckCircle2 size={15} /> Đã đăng
            </button>
          </form>
        </footer>
      )}
    </article>
  );
}
