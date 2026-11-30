import Link from "next/link";
import { Trophy } from "lucide-react";
import { Seal } from "@/components/Seal";
import { NoticeBar } from "@/components/NoticeBar";
import { FestivalArt } from "@/components/festival/FestivalArt";
import { FallingParticles } from "@/components/festival/FallingParticles";
import { getSettings } from "@/lib/settings";
import { getFestival } from "@/lib/festivals";
import { getCurrentUser } from "@/lib/reader-auth";
import { UserMenu } from "@/components/auth/UserMenu";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, user] = await Promise.all([getSettings(), getCurrentUser()]);
  const festival = getFestival(settings.festival);
  const notice = settings.noticeEnabled ? settings.noticeText.trim() : "";

  return (
    <>
      {notice && <NoticeBar text={notice} url={settings.noticeUrl} />}

      <header className="relative bg-son-dark text-gold-light">
        <div className="pattern-clouds absolute inset-0" aria-hidden />
        {festival && (
          <FestivalArt
            kind={festival.art}
            uid="hd"
            className="pointer-events-none absolute left-1/2 top-0 hidden h-full w-40 -translate-x-1/2 opacity-95 md:block lg:w-48"
          />
        )}
        <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-4">
          <Link href="/" className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Seal size={42} />
            <span className="leading-tight">
              <span className="block whitespace-nowrap font-serif text-lg font-bold text-paper-3 max-[359px]:sr-only sm:text-2xl sm:tracking-wide">
                Mộng Linh Các
              </span>
              <span className="hidden text-xs tracking-[0.2em] text-gold sm:block">ĐỌC TRUYỆN · NGHE TRUYỆN</span>
            </span>
          </Link>
          <nav className="flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-medium sm:gap-3 sm:text-base">
            {/* màn nhỏ: bấm logo để về kho truyện, nhường chỗ cho "Xếp hạng" */}
            <Link href="/" className="hidden rounded-sm px-3 py-1.5 hover:bg-son-deep/50 sm:block">
              Kho truyện
            </Link>
            <Link href="/bang-xep-hang" className="flex items-center rounded-sm px-2 py-1.5 hover:bg-son-deep/50 sm:px-3" title="Bảng xếp hạng">
              <Trophy size={20} strokeWidth={1.8} className="sm:hidden" aria-hidden />
              <span className="max-sm:sr-only">Xếp hạng</span>
            </Link>
            <Link href="/gioi-thieu" className="hidden rounded-sm px-3 py-1.5 hover:bg-son-deep/50 sm:block">
              Giới thiệu
            </Link>
            <UserMenu user={user ? { name: user.name } : null} />
          </nav>
        </div>
        <div className="pattern-meander bg-son-deep" aria-hidden />
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>

      <footer className="mt-12 bg-son-deep text-gold-light/80">
        <div className="pattern-meander bg-son-dark" aria-hidden />
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 px-4 py-6 text-center text-sm">
          <p className="font-serif text-base text-gold-light">Mộng Linh Các</p>
          <p>
            Web đọc truyện miễn phí, được duy trì nhờ link tiếp thị liên kết Shopee.{" "}
            <Link href="/gioi-thieu" className="underline decoration-gold/60 underline-offset-4 hover:text-paper-3">
              Tìm hiểu thêm
            </Link>
          </p>
        </div>
      </footer>

      {festival && settings.festivalEffects && <FallingParticles kind={festival.particle} />}
    </>
  );
}
