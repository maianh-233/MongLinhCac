"use client";

const RATES = [0.75, 1, 1.25, 1.5, 1.75, 2];

type Props = {
  disabled: boolean;
  voiceName: string;
  playing: boolean;
  started: boolean;
  index: number;
  total: number;
  rate: number;
  hasNext: boolean;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onPrev: () => void;
  onNext: () => void;
  onRate: (r: number) => void;
};

/** Thanh nghe audio cố định ở đáy màn hình. */
export function AudioBar(p: Props) {
  const unsupported = p.voiceName === "unsupported";
  const noVoice = p.voiceName === "none";
  const disabled = p.disabled || unsupported || p.voiceName === "server" || p.total === 0;
  const progress = p.total ? Math.round(((p.started ? p.index + 1 : 0) / p.total) * 100) : 0;

  const icon = "grid h-10 w-10 place-items-center rounded-full text-gold-light hover:bg-son-deep/60 disabled:opacity-40";

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-gold bg-son-dark text-gold-light shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.5)]">
      <div className="h-1 bg-son-deep">
        <div className="h-full bg-gold transition-[width] duration-300" style={{ width: `${progress}%` }} />
      </div>
      <div className="mx-auto flex max-w-3xl items-center gap-2 px-3 py-2 sm:gap-3">
        <span className="hidden font-serif text-sm text-gold sm:inline">Nghe truyện</span>

        <button className={icon} onClick={p.onPrev} disabled={disabled || !p.started} aria-label="Đoạn trước">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2v14H6zM20 5v14L9 12z" /></svg>
        </button>

        <button
          className="grid h-12 w-12 place-items-center rounded-full border-2 border-gold bg-son text-gold-light hover:brightness-110 disabled:opacity-40"
          onClick={p.playing ? p.onPause : p.onPlay}
          disabled={disabled}
          aria-label={p.playing ? "Tạm dừng" : "Phát"}
        >
          {p.playing ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z" /></svg>
          )}
        </button>

        <button className={icon} onClick={p.onNext} disabled={disabled || !p.started} aria-label="Đoạn sau">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M16 5h2v14h-2zM4 5v14l11-7z" /></svg>
        </button>

        <button className={icon} onClick={p.onStop} disabled={disabled || !p.started} aria-label="Dừng">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h12v12H6z" /></svg>
        </button>

        <div className="min-w-0 flex-1 text-xs leading-tight sm:text-sm">
          {p.disabled ? (
            <span className="opacity-80">Mở khóa để nghe</span>
          ) : unsupported ? (
            <span className="opacity-80">Trình duyệt không hỗ trợ nghe</span>
          ) : noVoice ? (
            <span className="opacity-80">Máy chưa có giọng tiếng Việt</span>
          ) : p.started ? (
            <span className="tabular-nums opacity-90">
              Đoạn {p.index + 1}/{p.total}
              {p.hasNext && <span className="hidden opacity-70 sm:inline"> · tự sang chương sau</span>}
            </span>
          ) : (
            <span className="opacity-80">Bấm ▶ để nghe</span>
          )}
        </div>

        <label className="flex items-center gap-1 text-xs">
          <span className="sr-only">Tốc độ đọc</span>
          <select
            value={p.rate}
            onChange={(e) => p.onRate(Number(e.target.value))}
            className="rounded-sm border border-gold/60 bg-son-deep px-1.5 py-1 text-gold-light"
          >
            {RATES.map((r) => (
              <option key={r} value={r}>
                {r}x
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
