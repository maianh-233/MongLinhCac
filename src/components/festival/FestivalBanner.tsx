import type { Festival } from "@/lib/festivals";
import { FestivalArt } from "./FestivalArt";

/** Băng lời chúc trên trang chủ khi admin bật giao diện ngày lễ */
export function FestivalBanner({ festival, greeting }: { festival: Festival; greeting: string }) {
  return (
    <section
      aria-label={festival.name}
      className="relative overflow-hidden border border-gold bg-gradient-to-br from-son-dark via-son to-son-deep text-gold-light shadow-[0_14px_30px_-16px_rgba(74,9,12,0.8)]"
    >
      <div className="pattern-clouds absolute inset-0" aria-hidden />
      <div className="pointer-events-none absolute inset-1.5 border border-gold-light/35" aria-hidden />
      <div className="relative flex flex-col items-center gap-2 px-5 py-6 sm:flex-row sm:gap-6 sm:px-8">
        <FestivalArt kind={festival.art} uid="fb-l" className="h-24 w-48 shrink-0 sm:h-28 sm:w-56" />
        <div className="flex-1 text-center sm:text-left">
          <p className="font-serif text-2xl font-bold tracking-wide text-paper-3 sm:text-3xl">{greeting || festival.greeting}</p>
          <p className="mt-1.5 text-gold-light/90">{festival.sub}</p>
        </div>
        <FestivalArt kind={festival.art} uid="fb-r" className="hidden h-24 w-48 shrink-0 -scale-x-100 lg:block" />
      </div>
    </section>
  );
}
