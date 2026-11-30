import Link from "next/link";
import { Seal } from "@/components/Seal";

/** Khung chung cho các trang đăng nhập / đăng ký / xác minh. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="flex justify-center py-4 sm:py-8">
      <div className="frame w-full max-w-md px-6 py-8 sm:px-9">
        <div className="flex flex-col items-center text-center">
          <Link href="/" aria-label="Về trang chủ">
            <Seal size={50} />
          </Link>
          <h1 className="mt-4 font-serif text-2xl font-bold text-son-dark">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
        </div>
        <div className="mt-7">{children}</div>
        {footer && <div className="mt-6 border-t border-gold/30 pt-5 text-center text-sm text-ink-soft">{footer}</div>}
      </div>
    </div>
  );
}
