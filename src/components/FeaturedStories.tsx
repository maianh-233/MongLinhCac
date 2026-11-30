import Link from "next/link";
import { StoryCover } from "./StoryCover";
import { STATUS_LABEL } from "@/lib/text";

type Story = {
  slug: string;
  title: string;
  author: string;
  coverUrl: string;
  description: string;
  status: "ONGOING" | "COMPLETED";
  _count: { chapters: number };
};

/** Mục "Truyện đề cử": các truyện admin ghim, thẻ ngang có giới thiệu ngắn */
export function FeaturedStories({ stories }: { stories: Story[] }) {
  return (
    <section>
      <h2 className="heading-orn mb-6 text-xl">Truyện đề cử</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {stories.map((s) => (
          <Link
            key={s.slug}
            href={`/truyen/${s.slug}`}
            className="frame group flex gap-4 p-4 transition-transform duration-200 hover:-translate-y-0.5"
          >
            <StoryCover title={s.title} coverUrl={s.coverUrl} className="w-24 shrink-0 self-start sm:w-28" />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="mb-1 inline-flex w-fit items-center gap-1 rounded-sm bg-son px-1.5 py-0.5 text-[11px] font-semibold tracking-wider text-gold-light">
                ĐỀ CỬ
              </span>
              <h3 className="line-clamp-2 font-serif text-lg font-bold leading-snug text-ink group-hover:text-son">{s.title}</h3>
              {s.author && <p className="line-clamp-1 text-sm text-ink-soft">{s.author}</p>}
              {s.description && <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-ink-soft">{s.description}</p>}
              <p className="mt-auto flex items-center gap-2 pt-2 text-xs text-ink-soft">
                <span className={s.status === "COMPLETED" ? "text-jade" : "text-son"}>{STATUS_LABEL[s.status]}</span>
                <span aria-hidden>·</span>
                <span>{s._count.chapters} chương</span>
                <span className="ml-auto font-semibold text-son group-hover:underline">Đọc ngay ›</span>
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
