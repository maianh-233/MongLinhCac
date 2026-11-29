"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CalendarClock, LayoutDashboard, Settings, ShoppingBag } from "lucide-react";

const NAV = [
  { href: "/admin", label: "Tổng quan", icon: LayoutDashboard, exact: true },
  { href: "/admin/truyen", label: "Truyện", icon: BookOpen },
  { href: "/admin/lich-dang", label: "Lịch đăng", icon: CalendarClock, badge: true },
  { href: "/admin/links", label: "Link Shopee", icon: ShoppingBag },
  { href: "/admin/cai-dat", label: "Cài đặt", icon: Settings },
];

export function AdminNav({ dueCount = 0 }: { dueCount?: number }) {
  const path = usePathname();
  return (
    <nav className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none] md:mx-0 md:flex-col md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
      {NAV.map(({ href, label, icon: Icon, exact, badge }) => {
        const active = exact ? path === href : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`relative flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              active ? "bg-gold/15 text-paper-3" : "text-gold-light/70 hover:bg-son-deep/50 hover:text-gold-light"
            }`}
          >
            {active && <span className="absolute inset-y-2 left-0 hidden w-[3px] rounded-full bg-gold md:block" aria-hidden />}
            <Icon size={18} strokeWidth={1.8} className={active ? "text-gold" : ""} />
            {label}
            {badge && dueCount > 0 && (
              <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1.5 text-[11px] font-bold text-son-deep">
                {dueCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
