import { StoryCard } from "./StoryCard";
import type { StoryCardData } from "@/lib/related";

/** Khối "Truyện tương tự". `compact` dùng ở cuối chương cuối cùng (1–2 truyện, có lời dẫn theo truyện đã hoàn thành hay chưa). */
export function RelatedStories(props: { stories: StoryCardData[]; compact?: boolean; completed?: boolean }) {
  const { stories, compact = false, completed = false } = props;
  if (stories.length === 0) return null;
  if (compact) {
    return (
      <section aria-labelledby="goi-y-title" className="frame p-5 text-center sm:p-6">
        <h2 id="goi-y-title" className="font-serif text-lg font-bold text-son-dark">
          {completed ? "Bạn đã đọc hết truyện" : "Bạn đã đọc tới chương mới nhất"}
        </h2>
        <p className="mt-1 text-sm text-ink-soft">
          {completed ? "Đọc tiếp một truyện tương tự nhé:" : "Trong lúc chờ chương mới, thử đọc truyện tương tự nhé:"}
        </p>
        <div className="mx-auto mt-5 grid max-w-sm grid-cols-2 gap-x-5 gap-y-6 text-left">
          {stories.map((s) => (
            <StoryCard key={s.slug} story={s} />
          ))}
        </div>
      </section>
    );
  }
  return (
    <section aria-labelledby="tuong-tu-title">
      <h2 id="tuong-tu-title" className="heading-orn mb-5 text-xl">
        Truyện tương tự
      </h2>
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
        {stories.map((s) => (
          <StoryCard key={s.slug} story={s} />
        ))}
      </div>
    </section>
  );
}
