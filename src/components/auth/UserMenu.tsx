"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogOut, UserRound } from "lucide-react";
import { logout } from "@/app/reader-actions";

const AUTH_PAGES = /^\/(dang-nhap|dang-ky|xac-minh|quen-mat-khau)(\/|$)/;

/** Góc phải thanh đầu trang: nút Đăng nhập, hoặc tên + menu khi đã đăng nhập. */
export function UserMenu({ user }: { user: { name: string } | null }) {
  const path = usePathname();
  const here = AUTH_PAGES.test(path) ? "/" : path;

  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!user) {
    if (AUTH_PAGES.test(path)) return null;
    return (
      <Link
        href={here === "/" ? "/dang-nhap" : `/dang-nhap?tiep=${encodeURIComponent(here)}`}
        className="rounded-sm border border-gold/50 px-3 py-1.5 hover:bg-son-deep/50"
      >
        Đăng nhập
      </Link>
    );
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-sm px-2 py-1.5 hover:bg-son-deep/50"
      >
        <span className="grid h-7 w-7 place-items-center rounded-full bg-gold font-serif text-sm font-bold text-son-deep" aria-hidden>
          {user.name.trim().charAt(0).toUpperCase()}
        </span>
        <span className="hidden max-w-32 truncate sm:inline">{user.name}</span>
        <span className="sr-only sm:hidden">Tài khoản của {user.name}</span>
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-1 w-52 overflow-hidden rounded-sm border border-gold/50 bg-paper-3 py-1 text-sm text-ink shadow-lg"
        >
          <p className="truncate border-b border-gold/30 px-4 py-2 font-semibold text-son-dark">{user.name}</p>
          <Link
            href="/tai-khoan"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-4 py-2 hover:bg-gold/15"
          >
            <UserRound size={16} /> Tài khoản
          </Link>
          <form action={logout}>
            <input type="hidden" name="tiep" value={here.startsWith("/tai-khoan") ? "/" : here} />
            <button role="menuitem" className="flex w-full items-center gap-2 px-4 py-2 text-left hover:bg-gold/15">
              <LogOut size={16} /> Đăng xuất
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
