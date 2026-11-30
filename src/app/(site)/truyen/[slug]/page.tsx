import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/reader-auth";
import { STATUS_LABEL, chapterPath, toParagraphs } from "@/lib/text";
import { StoryCover } from "@/components/StoryCover";
import { ContinueReading } from "@/components/ContinueReading";
import { StarRating } from "@/components/StarRating";
import { CommentSection } from "@/components/comments/CommentSection";
import { countStoryComments } from "@/lib/comments";
import { getRelatedStories } from "@/lib/related";
import { RelatedStories } from "@/components/RelatedStories";

export const dynamic = "force-dynamic";

const PER_PAGE = 100;

async function getStory(slug: string) {
  return prisma.story.findUnique({
    where: { slug },
    include: { _count: { select: { chapters: true } } },
  });
}

export async function generateMetadata({ params }: PageProps<"/truyen/[slug]">): Promise<Metadata> {
  const story = await getStory((await params).slug);
  if (!story) return {};
  return {
    title: story.title,
    description: story.description.slice(0, 160) || `Đọc truyện ${story.title}`,
    openGraph: { title: story.title, images: story.coverUrl ? [story.coverUrl] : undefined },
  };
}

export default async function StoryPage({ params, searchParams }: PageProps<"/truyen/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const story = await getStory(slug);
  if (!story) notFound();

  const total = story._count.chapters;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number(sp.trang) || 1));
  const user = await getCurrentUser();
  const [chapters, first, myRating, commentCount, related] = await Promise.all([
    prisma.chapter.findMany({
      where: { storyId: story.id },
      orderBy: { number: "asc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      select: { number: true, title: true },
    }),
    prisma.chapter.findFirst({ where: { storyId: story.id }, orderBy: { number: "asc" }, select: { number: true } }),
    user
      ? prisma.rating.findUnique({
          where: { storyId_userId: { storyId: story.id, userId: user.id } },
          select: { stars: true },
        })
      : null,
    countStoryComments(story.id),
    getRelatedStories(story, 6),
  ]);
  const storyPath = `/truyen/${story.slug}`;

  return (
    <div className="space-y-10">
      <script
        type="application/ld+json"
        // Thoát "<" để nội dung truyện không đóng được thẻ <script>
        dangerouslySetInnerHTML={{ __html: JSON.stringify(storyJsonLd(story, storyPath)).replace(/</g, "\\u003c") }}
      />
      <section className="frame grid gap-6 p-5 sm:grid-cols-[200px_1fr] sm:p-8">
        <StoryCover title={story.title} coverUrl={story.coverUrl} className="mx-auto w-44 sm:w-full" />
        <div>
          <h1 className="font-serif text-3xl font-bold text-son-dark">{story.title}</h1>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            {story.author && (
              <>
                <dt className="text-ink-soft">Tác giả</dt>
                <dd className="font-medium">{story.author}</dd>
              </>
            )}
            <dt className="text-ink-soft">Tình trạng</dt>
            <dd className={story.status === "COMPLETED" ? "text-jade" : "text-son"}>{STATUS_LABEL[story.status]}</dd>
            <dt className="text-ink-soft">Số chương</dt>
            <dd>{total}</dd>
            <dt className="text-ink-soft">Lượt đọc</dt>
            <dd>{story.views.toLocaleString("vi-VN")}</dd>
          </dl>
          <StarRating
            storyId={story.id}
            sum={story.ratingSum}
            count={story.ratingCount}
            mine={myRating?.stars ?? 0}
            loggedIn={!!user?.verified}
            loginHref={`/dang-nhap?tiep=${encodeURIComponent(storyPath)}`}
          >
            <a href="#binh-luan" className="text-sm text-ink-soft hover:text-son" title="Số bình luận (cả các chương)">
              <span aria-hidden>💬</span> {commentCount.toLocaleString("vi-VN")}
              <span className="sr-only"> bình luận</span>
            </a>
          </StarRating>
          {story.genres.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {story.genres.map((g) => (
                <Link
                  key={g}
                  href={`/?the=${encodeURIComponent(g)}`}
                  className="rounded-sm border border-gold/60 px-2.5 py-0.5 text-xs text-ink-soft hover:border-son hover:text-son"
                >
                  {g}
                </Link>
              ))}
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            {first && (
              <Link href={chapterPath(story.slug, first.number)} className="btn-son">
                Đọc từ đầu
              </Link>
            )}
            <ContinueReading slug={story.slug} />
          </div>
        </div>
      </section>

      {story.description && (
        <section>
          <h2 className="heading-orn mb-4 text-xl">Giới thiệu truyện</h2>
          <div className="space-y-3 font-serif leading-relaxed text-ink-soft">
            {toParagraphs(story.description).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </section>
      )}

      <section id="muc-luc" className="scroll-mt-6">
        <h2 className="heading-orn mb-4 text-xl">Mục lục</h2>
        {chapters.length === 0 ? (
          <p className="py-6 text-center text-ink-soft">Truyện chưa có chương nào.</p>
        ) : (
          <ul className="grid gap-x-6 border-t border-gold/40 sm:grid-cols-2">
            {chapters.map((c) => (
              <li key={c.number} className="border-b border-gold/30">
                <Link href={chapterPath(story.slug, c.number)} className="block truncate py-2.5 hover:text-son">
                  <span className="font-semibold text-son-dark">Chương {c.number}</span>
                  {c.title && <span className="text-ink-soft">: {c.title}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {pages > 1 && (
          <nav className="mt-6 flex flex-wrap justify-center gap-2" aria-label="Trang mục lục">
            {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
              <Link
                key={p}
                href={`/truyen/${story.slug}?trang=${p}#muc-luc`}
                className={`min-w-10 rounded-sm border px-2 py-1 text-center text-sm ${
                  p === page ? "border-son bg-son text-gold-light" : "border-gold/60 hover:border-son"
                }`}
              >
                {p}
              </Link>
            ))}
          </nav>
        )}
      </section>

      <RelatedStories stories={related} />

      <CommentSection storyId={story.id} chapterId={null} path={storyPath} />
    </div>
  );
}

/** Dữ liệu có cấu trúc cho Google (schema.org Book), có điểm sao khi đã có người chấm. */
function storyJsonLd(
  story: NonNullable<Awaited<ReturnType<typeof getStory>>>,
  path: string,
) {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return {
    "@context": "https://schema.org",
    "@type": "Book",
    name: story.title,
    url: new URL(path, base).toString(),
    ...(story.author && { author: { "@type": "Person", name: story.author } }),
    ...(story.coverUrl && { image: new URL(story.coverUrl, base).toString() }),
    ...(story.description && { description: story.description.slice(0, 300) }),
    ...(story.genres.length > 0 && { genre: story.genres }),
    inLanguage: "vi",
    ...(story.ratingCount > 0 && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: Math.round((story.ratingSum / story.ratingCount) * 10) / 10,
        ratingCount: story.ratingCount,
        bestRating: 5,
        worstRating: 1,
      },
    }),
  };
}
