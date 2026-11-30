import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { chapterPath, toParagraphs } from "@/lib/text";
import { ChapterReader } from "@/components/reader/ChapterReader";
import { CommentSection } from "@/components/comments/CommentSection";
import { RelatedStories } from "@/components/RelatedStories";
import { getRelatedStories } from "@/lib/related";

export const dynamic = "force-dynamic";

function parseNumber(segment: string) {
  const m = /^chuong-(\d+)$/.exec(segment);
  return m ? Number(m[1]) : null;
}

async function load(slug: string, segment: string) {
  const number = parseNumber(segment);
  if (number === null) return null;
  const story = await prisma.story.findUnique({ where: { slug }, select: { id: true, slug: true, title: true, genres: true, status: true } });
  if (!story) return null;
  const chapter = await prisma.chapter.findUnique({ where: { storyId_number: { storyId: story.id, number } } });
  if (!chapter) return null;
  return { story, chapter };
}

function pickRandom<T>(items: T[]): T | undefined {
  return items[Math.floor(Math.random() * items.length)];
}

export async function generateMetadata({ params }: PageProps<"/truyen/[slug]/[chuong]">): Promise<Metadata> {
  const { slug, chuong } = await params;
  const data = await load(slug, chuong);
  if (!data) return {};
  const t = `${data.story.title} - Chương ${data.chapter.number}${data.chapter.title ? `: ${data.chapter.title}` : ""}`;
  return { title: t, description: data.chapter.content.slice(0, 160) };
}

export default async function ChapterPage({ params, searchParams }: PageProps<"/truyen/[slug]/[chuong]">) {
  const { slug, chuong } = await params;
  const sp = await searchParams;
  const data = await load(slug, chuong);
  if (!data) notFound();
  const { story, chapter } = data;

  const [prev, next, settings, links] = await Promise.all([
    prisma.chapter.findFirst({
      where: { storyId: story.id, number: { lt: chapter.number } },
      orderBy: { number: "desc" },
      select: { number: true },
    }),
    prisma.chapter.findFirst({
      where: { storyId: story.id, number: { gt: chapter.number } },
      orderBy: { number: "asc" },
      select: { number: true },
    }),
    getSettings(),
    prisma.affiliateLink.findMany({ where: { active: true }, select: { id: true, url: true } }),
  ]);

  // Chương nằm trong "số chương đầu miễn phí" hoặc cổng đang tắt thì không cần bấm link
  // Hết chương để đọc tiếp thì gợi ý truyện khác
  const related = next ? [] : await getRelatedStories(story, 2);

  const needsGate = settings.gateEnabled && chapter.number > settings.freeChapters;
  const link = needsGate ? pickRandom(links) : undefined;

  return (
    <ChapterReader
      key={chapter.id}
      story={{ slug: story.slug, title: story.title }}
      chapter={{ id: chapter.id, number: chapter.number, title: chapter.title }}
      paragraphs={toParagraphs(chapter.content)}
      prevHref={prev ? chapterPath(story.slug, prev.number) : null}
      nextHref={next ? chapterPath(story.slug, next.number) : null}
      gate={link ? { linkId: link.id, url: link.url } : null}
      unlockHours={settings.unlockHours}
      autoplay={sp.nghe === "1"}
    >
      {related.length > 0 && (
        <div className="mb-12">
          <RelatedStories stories={related} compact completed={story.status === "COMPLETED"} />
        </div>
      )}
      <CommentSection
        storyId={story.id}
        chapterId={chapter.id}
        path={chapterPath(story.slug, chapter.number)}
        title={`Bình luận chương ${chapter.number}`}
      />
    </ChapterReader>
  );
}
