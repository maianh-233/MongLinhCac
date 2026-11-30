import Link from "next/link";
import { StoryCover } from "./StoryCover";
import { MIN_RATINGS_ON_CARD, STATUS_LABEL, formatRating } from "@/lib/text";

type Props = {
  story: {
    slug: string;
    title: string;
    author: string;
    coverUrl: string;
    status: "ONGOING" | "COMPLETED";
    ratingSum: number;
    ratingCount: number;
    _count: { chapters: number };
  };
};

export function StoryCard({ story }: Props) {
  const rating = story.ratingCount >= MIN_RATINGS_ON_CARD ? formatRating(story.ratingSum, story.ratingCount) : null;
  return (
    <Link href={`/truyen/${story.slug}`} className="group block">
      <div className="transition-transform duration-200 group-hover:-translate-y-1">
        <StoryCover title={story.title} coverUrl={story.coverUrl} className="shadow-[0_10px_24px_-14px_rgba(74,9,12,0.7)]" />
      </div>
      <h3 className="mt-3 line-clamp-2 font-serif font-bold leading-snug text-ink group-hover:text-son">{story.title}</h3>
      {story.author && <p className="mt-0.5 line-clamp-1 text-sm text-ink-soft">{story.author}</p>}
      <p className="mt-1 flex items-center gap-2 text-xs text-ink-soft">
        <span className={story.status === "COMPLETED" ? "text-jade" : "text-son"}>{STATUS_LABEL[story.status]}</span>
        <span aria-hidden>·</span>
        <span>{story._count.chapters} chương</span>
        {rating && (
          <>
            <span aria-hidden>·</span>
            <span className="text-gold-dark" title={`${story.ratingCount} lượt đánh giá`}>
              <span aria-hidden>★</span> {rating}
              <span className="sr-only"> trên 5 sao</span>
            </span>
          </>
        )}
      </p>
    </Link>
  );
}
