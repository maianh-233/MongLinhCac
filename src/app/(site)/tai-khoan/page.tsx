import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut, MonitorSmartphone } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/reader-auth";
import { chapterPath } from "@/lib/text";
import { logout, logoutEverywhere } from "@/app/reader-actions";
import { ChangePasswordForm, ProfileForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = { title: "Tài khoản", robots: { index: false } };

const dateFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "medium" });

export default async function AccountPage({ searchParams }: PageProps<"/tai-khoan">) {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap?tiep=/tai-khoan");
  const justReset = (await searchParams)["doi-mat-khau"] === "1";

  const [info, ratings, comments] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { createdAt: true } }),
    prisma.rating.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      take: 20,
      select: { stars: true, story: { select: { title: true, slug: true } } },
    }),
    prisma.comment.findMany({
      where: { userId: user.id, deletedAt: null, hiddenAt: null },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        content: true,
        createdAt: true,
        story: { select: { title: true, slug: true } },
        chapter: { select: { number: true } },
      },
    }),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-son-dark">{user.name}</h1>
          <p className="text-sm text-ink-soft">
            {user.email} · Tham gia {dateFmt.format(info.createdAt)}
          </p>
        </div>
        <form action={logout}>
          <input type="hidden" name="tiep" value="/" />
          <button className="btn-ghost">
            <LogOut size={16} /> Đăng xuất
          </button>
        </form>
      </header>

      {justReset && (
        <p role="status" className="rounded-sm border border-jade/40 bg-jade/10 px-3 py-2 text-sm text-jade">
          Đã đặt lại mật khẩu. Các thiết bị khác đã được đăng xuất.
        </p>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="frame px-5 py-6">
          <h2 className="mb-4 font-serif text-lg font-bold text-son">Thông tin</h2>
          <ProfileForm name={user.name} />
        </section>
        <section className="frame px-5 py-6">
          <h2 className="mb-4 font-serif text-lg font-bold text-son">Đổi mật khẩu</h2>
          <ChangePasswordForm />
        </section>
      </div>

      <section className="frame px-5 py-6">
        <h2 className="mb-3 font-serif text-lg font-bold text-son">Truyện đã chấm sao</h2>
        {ratings.length === 0 ? (
          <p className="text-sm text-ink-soft">Bạn chưa chấm sao truyện nào.</p>
        ) : (
          <ul className="divide-y divide-gold/25">
            {ratings.map((r) => (
              <li key={r.story.slug} className="flex items-center justify-between gap-3 py-2 text-sm">
                <Link href={`/truyen/${r.story.slug}`} className="hover:text-son">
                  {r.story.title}
                </Link>
                <span className="shrink-0 text-gold-dark" aria-label={`${r.stars} sao`}>
                  {"★".repeat(r.stars)}
                  <span className="text-gold/40">{"★".repeat(5 - r.stars)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="frame px-5 py-6">
        <h2 className="mb-3 font-serif text-lg font-bold text-son">Bình luận gần đây</h2>
        {comments.length === 0 ? (
          <p className="text-sm text-ink-soft">Bạn chưa bình luận.</p>
        ) : (
          <ul className="divide-y divide-gold/25">
            {comments.map((c) => {
              const href = c.chapter ? chapterPath(c.story.slug, c.chapter.number) : `/truyen/${c.story.slug}`;
              return (
                <li key={c.id} className="py-2.5 text-sm">
                  <p className="text-xs text-ink-soft">
                    <Link href={`${href}#binh-luan`} className="font-medium text-son hover:underline">
                      {c.story.title}
                      {c.chapter && ` · Chương ${c.chapter.number}`}
                    </Link>{" "}
                    · {dateFmt.format(c.createdAt)}
                  </p>
                  <p className="mt-0.5 line-clamp-2 whitespace-pre-line">{c.content}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="frame px-5 py-6">
        <h2 className="mb-1 font-serif text-lg font-bold text-son">Bảo mật</h2>
        <p className="mb-4 text-sm text-ink-soft">
          Nghi ngờ người khác đang dùng tài khoản của bạn? Đăng xuất khỏi mọi thiết bị, kể cả máy này.
        </p>
        <form action={logoutEverywhere}>
          <button className="btn-ghost">
            <MonitorSmartphone size={16} /> Đăng xuất khỏi mọi thiết bị
          </button>
        </form>
      </section>
    </div>
  );
}
