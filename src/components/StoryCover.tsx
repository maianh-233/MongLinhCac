/* eslint-disable @next/next/no-img-element -- ảnh bìa là URL bất kỳ do admin dán vào */
import { Seal } from "./Seal";

export function StoryCover({ title, coverUrl, className = "" }: { title: string; coverUrl: string; className?: string }) {
  return (
    <div className={`relative aspect-[3/4] overflow-hidden border border-gold/70 bg-son-dark ${className}`}>
      {coverUrl ? (
        <img src={coverUrl} alt={`Bìa truyện ${title}`} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <div className="pattern-clouds flex h-full w-full flex-col items-center justify-between bg-gradient-to-b from-son to-son-deep p-3">
          <span className="[writing-mode:vertical-rl] line-clamp-2 max-h-[80%] leading-snug font-serif text-lg font-bold tracking-widest text-gold-light">
            {title}
          </span>
          <Seal size={26} />
        </div>
      )}
      <div className="pointer-events-none absolute inset-1 border border-gold-light/40" aria-hidden />
    </div>
  );
}
