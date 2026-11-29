import Link from "next/link";
import { Seal } from "@/components/Seal";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="relative bg-son-dark text-gold-light">
        <div className="pattern-clouds absolute inset-0" aria-hidden />
        <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="flex items-center gap-3">
            <Seal size={42} />
            <span className="leading-tight">
              <span className="block font-serif text-xl font-bold tracking-wide text-paper-3 sm:text-2xl">
                Mộng Linh Các
              </span>
              <span className="hidden text-xs tracking-[0.2em] text-gold sm:block">ĐỌC TRUYỆN · NGHE TRUYỆN</span>
            </span>
          </Link>
          <nav className="flex items-center gap-1 text-sm font-medium sm:gap-3 sm:text-base">
            <Link href="/" className="rounded-sm px-3 py-1.5 hover:bg-son-deep/50">
              Kho truyện
            </Link>
            <Link href="/gioi-thieu" className="rounded-sm px-3 py-1.5 hover:bg-son-deep/50">
              Giới thiệu
            </Link>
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
    </>
  );
}
