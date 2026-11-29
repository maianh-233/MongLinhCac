"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { BellRing, X } from "lucide-react";
import { useStorage, writeStorage } from "@/hooks/useStorage";

type Upcoming = { id: number; title: string; platform: string; at: string };

function subscribePermission(cb: () => void) {
  // không có sự kiện đổi quyền chung cho mọi trình duyệt: kiểm tra lại khi quay về tab
  window.addEventListener("focus", cb);
  return () => window.removeEventListener("focus", cb);
}

function permissionSnapshot() {
  return "Notification" in window ? Notification.permission : "unsupported";
}

/**
 * Nhắc lịch đăng khi đang mở trang quản trị:
 * - Hộp nhắc góc màn hình nếu có bài đến hạn
 * - Thông báo của trình duyệt đúng giờ đăng (nếu đã cho phép)
 */
export function PostReminder({ dueCount, upcoming }: { dueCount: number; upcoming: Upcoming[] }) {
  const router = useRouter();
  const [dismissed, setDismissed] = useState(false);
  const permission = useSyncExternalStore(subscribePermission, permissionSnapshot, () => "unsupported");

  useEffect(() => {
    const timers = upcoming.map((p) => {
      const wait = new Date(p.at).getTime() - Date.now();
      if (wait < 0 || wait > 24 * 3_600_000) return null;
      return setTimeout(() => {
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification(`Đến giờ đăng ${p.platform}`, { body: p.title, tag: `post-${p.id}` });
        }
        setDismissed(false);
        router.refresh();
      }, wait);
    });
    return () => timers.forEach((t) => t && clearTimeout(t));
  }, [upcoming, router]);

  const showBox = dueCount > 0 && !dismissed;
  const hideAsk = useStorage("mlc:hide-notif-ask");
  const askPermission = permission === "default" && !hideAsk && (dueCount > 0 || upcoming.length > 0);

  if (!showBox && !askPermission) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[min(22rem,calc(100vw-2rem))] space-y-2">
      {showBox && (
        <div className="card animate-rise flex items-start gap-3 border-son/50 p-4 shadow-xl" role="status">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-son text-gold-light">
            <BellRing size={19} />
          </span>
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-semibold text-son-dark">Có {dueCount} bài cần đăng</p>
            <p className="text-ink-soft">Văn án đã soạn sẵn, vào lịch đăng để sao chép.</p>
            <Link href="/admin/lich-dang" className="mt-2 inline-block font-semibold text-son underline underline-offset-4">
              Xem lịch đăng
            </Link>
          </div>
          <button className="icon-btn !h-7 !w-7" onClick={() => setDismissed(true)} aria-label="Ẩn nhắc nhở">
            <X size={15} />
          </button>
        </div>
      )}
      {askPermission && (
        <div className="card flex items-center gap-1 py-1 pl-4 pr-1 text-sm shadow-lg">
          <button
            className="flex flex-1 items-center gap-2 py-1.5 text-left text-ink-soft hover:text-son"
            onClick={() => Notification.requestPermission().then(() => window.dispatchEvent(new Event("focus")))}
          >
            <BellRing size={16} className="shrink-0" /> Bật thông báo để được nhắc đúng giờ đăng
          </button>
          <button className="icon-btn !h-7 !w-7" onClick={() => writeStorage("mlc:hide-notif-ask", "1")} aria-label="Ẩn">
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
