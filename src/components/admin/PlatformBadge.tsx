import { PLATFORMS, type PlatformId } from "@/lib/schedule";

/** Biểu tượng nền tảng: chữ "f" của Facebook, nốt nhạc của TikTok */
export function PlatformIcon({ platform, size = 32 }: { platform: PlatformId; size?: number }) {
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-lg text-white"
      style={{ width: size, height: size, background: PLATFORMS[platform].color }}
    >
      {platform === "FACEBOOK" ? (
        <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="currentColor">
          <path d="M14 8V6.5c0-.8.2-1.3 1.4-1.3H17V2.2c-.3 0-1.3-.2-2.5-.2C12 2 10.6 3.5 10.6 6.1V8H8v3.3h2.6V22H14V11.3h2.7L17 8h-3z" />
        </svg>
      ) : (
        <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="currentColor">
          <path d="M16.6 2h-3.4v13.4a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.1a6.4 6.4 0 1 0 5.4 6.3V8.6a8 8 0 0 0 4.4 1.3V6.5A4.6 4.6 0 0 1 16.6 2z" />
        </svg>
      )}
    </span>
  );
}
