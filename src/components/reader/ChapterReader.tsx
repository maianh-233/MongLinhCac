"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { storageKeys, useStorage, writeStorage } from "@/hooks/useStorage";
import { getVoiceByUri, useVietnameseVoiceName } from "@/hooks/useVietnameseVoice";
import { toSpeechChunks } from "@/lib/text";
import { ShopeeGate } from "./ShopeeGate";
import { AudioBar } from "./AudioBar";
import { ReportButton } from "./ReportButton";
import { TocDrawer } from "./TocDrawer";

export type ChapterReaderProps = {
  story: { slug: string; title: string };
  chapter: { id: number; number: number; title: string };
  paragraphs: string[];
  prevHref: string | null;
  nextHref: string | null;
  /** null = chương này không cần bấm link */
  gate: { linkId: number; url: string } | null;
  unlockHours: number;
  /** đến từ chương trước đang nghe dở -> tự phát tiếp */
  autoplay: boolean;
  /** Hiện bên dưới chương, trên thanh nghe audio (khung bình luận) */
  children?: React.ReactNode;
};

type Theme = "paper" | "light" | "night";
const THEMES: { id: Theme; label: string }[] = [
  { id: "paper", label: "Giấy" },
  { id: "light", label: "Trắng" },
  { id: "night", label: "Đêm" },
];
type Font = "serif" | "sans";
const FONTS: { id: Font; label: string }[] = [
  { id: "serif", label: "Có chân" },
  { id: "sans", label: "Không chân" },
];

const LEADINGS = [
  { id: 1.6, label: "Sát" },
  { id: 1.9, label: "Vừa" },
  { id: 2.2, label: "Thoáng" },
] as const;
type Leading = (typeof LEADINGS)[number]["id"];

type Width = "narrow" | "medium" | "wide";
const WIDTHS: { id: Width; label: string; className: string }[] = [
  { id: "narrow", label: "Hẹp", className: "max-w-2xl" },
  { id: "medium", label: "Vừa", className: "max-w-3xl" },
  { id: "wide", label: "Rộng", className: "max-w-5xl" },
];

type ReaderPrefs = { size: number; theme: Theme; font: Font; leading: Leading; width: Width };
const DEFAULT_READER: ReaderPrefs = { size: 19, theme: "paper", font: "serif", leading: 1.9, width: "medium" };
const MIN_SIZE = 14;
const MAX_SIZE = 30;

/** Đọc cài đặt đã lưu; ô nào thiếu hoặc giá trị lạ thì dùng mặc định. */
function parseReader(raw: string | null | undefined): ReaderPrefs {
  let v: Record<string, unknown> = {};
  try {
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object") v = parsed;
  } catch {
    /* dùng mặc định */
  }
  const size = typeof v.size === "number" && v.size >= MIN_SIZE && v.size <= MAX_SIZE ? Math.round(v.size) : DEFAULT_READER.size;
  const pick = <T,>(value: unknown, options: readonly { id: T }[], fallback: T) =>
    options.some((o) => o.id === value) ? (value as T) : fallback;
  return {
    size,
    theme: pick(v.theme, THEMES, DEFAULT_READER.theme),
    font: pick(v.font, FONTS, DEFAULT_READER.font),
    leading: pick(v.leading, LEADINGS, DEFAULT_READER.leading),
    width: pick(v.width, WIDTHS, DEFAULT_READER.width),
  };
}

function isFresh(stamp: string | null | undefined, hours: number) {
  const t = Number(stamp);
  return Number.isFinite(t) && t > 0 && Date.now() - t < hours * 3_600_000;
}

function beacon(url: string, data: object) {
  const body = JSON.stringify(data);
  if (navigator.sendBeacon?.(url, new Blob([body], { type: "application/json" }))) return;
  fetch(url, { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
}

export function ChapterReader(props: ChapterReaderProps) {
  const { story, chapter, paragraphs, prevHref, nextHref, gate, unlockHours, autoplay } = props;
  const router = useRouter();

  // ── Mở khóa ──────────────────────────────────────────
  const unlockStamp = useStorage(storageKeys.unlock(chapter.id));
  const lockState: "checking" | "locked" | "unlocked" = !gate
    ? "unlocked"
    : unlockStamp === undefined
      ? "checking"
      : isFresh(unlockStamp, unlockHours)
        ? "unlocked"
        : "locked";

  // ── Cài đặt đọc ──────────────────────────────────────
  const readerRaw = useStorage(storageKeys.reader);
  const reader = useMemo(() => parseReader(readerRaw), [readerRaw]);
  const setReader = (patch: Partial<ReaderPrefs>) =>
    writeStorage(storageKeys.reader, JSON.stringify({ ...reader, ...patch }));
  const widthClass = WIDTHS.find((w) => w.id === reader.width)?.className ?? "max-w-3xl";

  const rateRaw = useStorage(storageKeys.rate);
  const rate = Number(rateRaw) || 1;

  // ── Ghi tiến độ đọc & lượt xem ───────────────────────
  useEffect(() => {
    writeStorage(storageKeys.progress(story.slug), JSON.stringify({ n: chapter.number, t: chapter.title }));
  }, [story.slug, chapter.number, chapter.title]);

  useEffect(() => {
    if (lockState !== "unlocked") return;
    const key = `mlc:viewed:${chapter.id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* bỏ qua */
    }
    beacon("/api/view", { chapterId: chapter.id });
  }, [lockState, chapter.id]);

  // ── Giọng đọc ────────────────────────────────────────
  const voiceName = useVietnameseVoiceName();
  const chunks = useMemo(
    () => paragraphs.flatMap((p, pi) => toSpeechChunks(p).map((text) => ({ p: pi, text }))),
    [paragraphs],
  );
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const token = useRef(0);

  const speakFrom = useCallback(
    (start: number, speed = rate) => {
      if (!("speechSynthesis" in window)) return;
      const myToken = ++token.current;
      speechSynthesis.cancel();
      const voice = getVoiceByUri(voiceName);

      const run = (i: number) => {
        if (token.current !== myToken) return;
        if (i >= chunks.length) {
          // hết chương: sang chương sau và đọc tiếp
          setPlaying(false);
          setIndex(0);
          setStarted(false);
          if (nextHref) router.push(`${nextHref}?nghe=1`);
          return;
        }
        const u = new SpeechSynthesisUtterance(chunks[i].text);
        u.lang = "vi-VN";
        u.rate = speed;
        if (voice) u.voice = voice;
        u.onend = () => run(i + 1);
        u.onerror = (e) => {
          if (token.current !== myToken || e.error === "interrupted" || e.error === "canceled") return;
          setPlaying(false);
        };
        setIndex(i);
        speechSynthesis.speak(u);
      };

      setPlaying(true);
      setStarted(true);
      run(start);
    },
    [chunks, rate, voiceName, nextHref, router],
  );

  const pause = useCallback(() => {
    token.current++;
    speechSynthesis.cancel();
    setPlaying(false);
  }, []);

  const stop = useCallback(() => {
    token.current++;
    speechSynthesis.cancel();
    setPlaying(false);
    setStarted(false);
    setIndex(0);
  }, []);

  // dừng đọc khi rời trang
  useEffect(
    () => () => {
      token.current++;
      if ("speechSynthesis" in window) speechSynthesis.cancel();
    },
    [],
  );

  // tự phát khi chuyển từ chương trước sang (chương đã mở khóa sẵn)
  const autoStarted = useRef(false);
  useEffect(() => {
    if (!autoplay || autoStarted.current || lockState !== "unlocked") return;
    if (voiceName === "server" || voiceName === "unsupported") return;
    autoStarted.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- khởi động trình đọc của trình duyệt (hệ thống bên ngoài) khi trang mở
    speakFrom(0);
  }, [autoplay, lockState, voiceName, speakFrom]);

  // cuộn tới đoạn đang đọc
  const activeParagraph = started ? chunks[index]?.p ?? -1 : -1;
  useEffect(() => {
    if (activeParagraph < 0) return;
    const el = document.getElementById(`p-${activeParagraph}`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 80 || r.bottom > window.innerHeight - 120) el.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [activeParagraph]);

  const handleUnlock = () => {
    if (!gate) return;
    writeStorage(storageKeys.unlock(chapter.id), String(Date.now()));
    beacon("/api/unlock", { chapterId: chapter.id, linkId: gate.linkId });
    if (autoplay && !autoStarted.current) {
      autoStarted.current = true;
      speakFrom(0);
    }
  };

  const changeRate = (r: number) => {
    writeStorage(storageKeys.rate, String(r));
    if (playing) speakFrom(index, r);
  };

  // ── Mục lục ──────────────────────────────────────────
  const [tocOpen, setTocOpen] = useState(false);
  const openToc = () => setTocOpen(true);

  const locked = lockState !== "unlocked";
  const heading = `Chương ${chapter.number}${chapter.title ? `: ${chapter.title}` : ""}`;

  return (
    <div className="pb-28">
      <nav className="mb-4 text-sm text-ink-soft" aria-label="Đường dẫn">
        <Link href="/" className="hover:text-son">
          Kho truyện
        </Link>
        <span className="mx-2 text-gold-dark">›</span>
        <Link href={`/truyen/${story.slug}`} className="hover:text-son">
          {story.title}
        </Link>
      </nav>

      <article
        className={`frame reader-theme-${reader.theme} mx-auto ${widthClass} px-5 py-8 transition-[max-width] duration-300 sm:px-12 sm:py-12`}
      >
        <header className="mb-8 text-center">
          <p className="font-serif text-sm tracking-widest text-gold-dark">{story.title}</p>
          <h1 className="mt-2 font-serif text-2xl font-bold text-son sm:text-3xl">{heading}</h1>
          <div className="mx-auto mt-4 h-px w-40 bg-gradient-to-r from-transparent via-gold to-transparent" />
        </header>

        <ReaderSettings
          prefs={reader}
          onChange={setReader}
          onReset={() => writeStorage(storageKeys.reader, JSON.stringify(DEFAULT_READER))}
        />

        <ChapterNav prevHref={prevHref} nextHref={nextHref} onToc={openToc} />

        <div
          className={`reader relative mt-8 transition-[filter] ${locked ? "pointer-events-none select-none blur-[6px]" : ""}`}
          style={{
            fontSize: reader.size,
            lineHeight: reader.leading,
            fontFamily: reader.font === "sans" ? "var(--font-sans)" : "var(--font-serif)",
          }}
          aria-hidden={locked}
        >
          {paragraphs.map((p, i) => (
            <p key={i} id={`p-${i}`} className={i === activeParagraph ? "speaking" : undefined}>
              {p}
            </p>
          ))}
        </div>

        <div className="mt-10 text-center font-serif text-gold-dark" aria-hidden>
          ❖ ❖ ❖
        </div>
        <div className="mt-6">
          <ChapterNav prevHref={prevHref} nextHref={nextHref} onToc={openToc} />
        </div>
        <div className="mt-8">
          <ReportButton chapterId={chapter.id} chapterLabel={`chương ${chapter.number}`} />
        </div>
      </article>

      {props.children && <div className="mx-auto mt-12 max-w-3xl">{props.children}</div>}

      <TocDrawer
        storySlug={story.slug}
        storyTitle={story.title}
        current={chapter.number}
        open={tocOpen}
        onClose={() => setTocOpen(false)}
      />

      {lockState === "locked" && gate && (
        <ShopeeGate url={gate.url} chapterLabel={`Chương ${chapter.number}`} onUnlock={handleUnlock} />
      )}

      <AudioBar
        disabled={locked}
        voiceName={voiceName}
        playing={playing}
        started={started}
        index={index}
        total={chunks.length}
        rate={rate}
        hasNext={!!nextHref}
        onPlay={() => speakFrom(started ? index : 0)}
        onPause={pause}
        onStop={stop}
        onPrev={() => speakFrom(Math.max(0, index - 1))}
        onNext={() => speakFrom(index + 1)}
        onRate={changeRate}
      />
    </div>
  );
}

const BTN = "h-8 min-w-8 rounded-sm border border-gold/60 px-2.5 text-sm hover:border-son";
const BTN_ON = "border-son bg-son text-gold-light";

/** Nút bấm "Aa" mở bảng tùy chỉnh: cỡ chữ, nền, font, giãn dòng, độ rộng. */
function ReaderSettings(props: { prefs: ReaderPrefs; onChange: (p: Partial<ReaderPrefs>) => void; onReset: () => void }) {
  const { prefs, onChange } = props;
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isDefault = JSON.stringify(prefs) === JSON.stringify(DEFAULT_READER);

  return (
    <div className="mb-6 text-sm">
      <div className="flex justify-center">
        <button
          ref={toggleRef}
          type="button"
          className={`${BTN} inline-flex items-center gap-2 ${open ? BTN_ON : ""}`}
          aria-expanded={open}
          aria-controls="reader-settings"
          onClick={() => setOpen((o) => !o)}
        >
          <span className="font-serif text-base leading-none" aria-hidden>
            Aa
          </span>
          Tùy chỉnh đọc
        </button>
      </div>

      {open && (
        <div
          id="reader-settings"
          role="group"
          aria-label="Tùy chỉnh đọc"
          className="mx-auto mt-3 max-w-md space-y-3 rounded-md border border-gold/40 p-4"
        >
          <Row label="Cỡ chữ">
            <button
              type="button"
              className={BTN}
              onClick={() => onChange({ size: Math.max(MIN_SIZE, prefs.size - 1) })}
              disabled={prefs.size <= MIN_SIZE}
              aria-label="Giảm cỡ chữ"
            >
              A−
            </button>
            <span className="w-7 text-center tabular-nums" aria-live="polite">
              {prefs.size}
            </span>
            <button
              type="button"
              className={BTN}
              onClick={() => onChange({ size: Math.min(MAX_SIZE, prefs.size + 1) })}
              disabled={prefs.size >= MAX_SIZE}
              aria-label="Tăng cỡ chữ"
            >
              A+
            </button>
          </Row>
          <Choice label="Nền" options={THEMES} value={prefs.theme} onPick={(theme) => onChange({ theme })} />
          <Choice
            label="Kiểu chữ"
            options={FONTS}
            value={prefs.font}
            onPick={(font) => onChange({ font })}
            optionClass={(id) => (id === "serif" ? "font-serif" : "font-sans")}
          />
          <Choice label="Giãn dòng" options={LEADINGS} value={prefs.leading} onPick={(leading) => onChange({ leading })} />
          {/* Trên điện thoại cột chữ luôn full màn hình nên ẩn mục này */}
          <div className="hidden sm:block">
            <Choice label="Độ rộng" options={WIDTHS} value={prefs.width} onPick={(width) => onChange({ width })} />
          </div>
          <div className="flex justify-end border-t border-gold/30 pt-3">
            <button type="button" className="text-xs underline opacity-70 hover:opacity-100 disabled:no-underline disabled:opacity-40" onClick={props.onReset} disabled={isDefault}>
              Về mặc định
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <span className="w-20 shrink-0 pt-1.5 opacity-70">{label}</span>
      {/* nút nào xuống dòng thì vẫn thẳng hàng với các nút phía trên, không trôi về dưới nhãn */}
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

function Choice<T extends string | number>(props: {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onPick: (v: T) => void;
  optionClass?: (id: T) => string;
}) {
  return (
    <Row label={props.label}>
      {props.options.map((o) => (
        <button
          key={o.id}
          type="button"
          className={`${BTN} ${props.optionClass?.(o.id) ?? ""} ${props.value === o.id ? BTN_ON : ""}`}
          onClick={() => props.onPick(o.id)}
          aria-pressed={props.value === o.id}
        >
          {o.label}
        </button>
      ))}
    </Row>
  );
}

function ChapterNav({ prevHref, nextHref, onToc }: { prevHref: string | null; nextHref: string | null; onToc: () => void }) {
  return (
    <div className="flex items-center justify-center gap-2">
      <Link href={prevHref ?? "#"} className="btn-ghost" aria-disabled={!prevHref}>
        ‹ <span className="sm:hidden">Trước</span>
        <span className="hidden sm:inline">Chương trước</span>
      </Link>
      <button type="button" className="btn-ghost" onClick={onToc} aria-haspopup="dialog">
        ☰ <span className="hidden sm:inline">Mục lục</span>
        <span className="sr-only sm:hidden">Mục lục</span>
      </button>
      <Link href={nextHref ?? "#"} className="btn-ghost" aria-disabled={!nextHref}>
        <span className="sm:hidden">Sau</span>
        <span className="hidden sm:inline">Chương sau</span> ›
      </Link>
    </div>
  );
}
