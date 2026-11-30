"use client";

import { usePathname } from "next/navigation";
import type { ParticleKind } from "@/lib/festivals";
import { ParticleShape } from "./FestivalArt";

const COUNT = 16;

/**
 * Hoa/sao rơi nhẹ trên màn hình. Không hiện ở trang đọc chương để khỏi rối mắt,
 * tắt hẳn khi máy bật "giảm chuyển động". Vị trí tính cố định theo thứ tự để
 * server và trình duyệt render giống nhau.
 */
export function FallingParticles({ kind }: { kind: ParticleKind }) {
  const pathname = usePathname();
  if (/^\/truyen\/[^/]+\/[^/]+/.test(pathname)) return null;

  return (
    <div className="festival-particles pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden>
      {Array.from({ length: COUNT }, (_, i) => {
        const size = 12 + ((i * 7) % 11);
        const style = {
          left: `${(i * 37 + 5) % 100}%`,
          width: size,
          height: size,
          animationDuration: `${11 + ((i * 5) % 9)}s`,
          animationDelay: `-${(i * 1.7) % 14}s`,
          opacity: 0.55 + ((i * 3) % 5) * 0.09,
        } as React.CSSProperties;
        return (
          <span key={i} className={`festival-fall ${i >= 9 ? "max-sm:hidden" : ""}`} style={style}>
            <span className="festival-sway" style={{ animationDuration: `${3 + (i % 4)}s` }}>
              <ParticleShape kind={kind} i={i} />
            </span>
          </span>
        );
      })}
    </div>
  );
}
