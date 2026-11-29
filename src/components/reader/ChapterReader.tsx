"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { storageKeys, useStorage, writeStorage } from "@/hooks/useStorage";
import { getVoiceByUri, useVietnameseVoiceName } from "@/hooks/useVietnameseVoice";
import { toSpeechChunks } from "@/lib/text";
import { ShopeeGate } from "./ShopeeGate";
import { AudioBar } from "./AudioBar";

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
};

type Theme = "paper" | "light" | "night";
const THEMES: { id: Theme; label: string }[] = [
  { id: "paper", label: "Giấy" },
  { id: "light", label: "Trắng" },
  { id: "night", label: "Đêm" },
];
const DEFAULT_READER = { size: 19, theme: "paper" as Theme };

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
  const reader = useMemo(() => {
    try {
      return { ...DEFAULT_READER, ...(readerRaw ? JSON.parse(readerRaw) : {}) } as typeof DEFAULT_READER;
    } catch {
      return DEFAULT_READER;
    }
  }, [readerRaw]);
  const setReader = (patch: Partial<typeof DEFAULT_READER>) =>
    writeStorage(storageKeys.reader, JSON.stringify({ ...reader, ...patch }));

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

      <article className={`frame reader-theme-${reader.theme} mx-auto max-w-3xl px-5 py-8 sm:px-12 sm:py-12`}>
        <header className="mb-8 text-center">
          <p className="font-serif text-sm tracking-widest text-gold-dark">{story.title}</p>
          <h1 className="mt-2 font-serif text-2xl font-bold text-son sm:text-3xl">{heading}</h1>
          <div className="mx-auto mt-4 h-px w-40 bg-gradient-to-r from-transparent via-gold to-transparent" />
        </header>

        <Toolbar
          size={reader.size}
          theme={reader.theme}
          onSize={(size) => setReader({ size })}
          onTheme={(theme) => setReader({ theme })}
        />

        <ChapterNav prevHref={prevHref} nextHref={nextHref} storySlug={story.slug} />

        <div
          className={`reader relative mt-8 transition-[filter] ${locked ? "pointer-events-none select-none blur-[6px]" : ""}`}
          style={{ fontSize: reader.size }}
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
          <ChapterNav prevHref={prevHref} nextHref={nextHref} storySlug={story.slug} />
        </div>
      </article>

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

function Toolbar(props: {
  size: number;
  theme: Theme;
  onSize: (n: number) => void;
  onTheme: (t: Theme) => void;
}) {
  const btn = "h-8 min-w-8 rounded-sm border border-gold/60 px-2 text-sm hover:border-son";
  return (
    <div className="mb-6 flex flex-wrap items-center justify-center gap-2 text-sm">
      <span className="opacity-70">Cỡ chữ</span>
      <button className={btn} onClick={() => props.onSize(Math.max(14, props.size - 1))} aria-label="Giảm cỡ chữ">
        A−
      </button>
      <span className="w-6 text-center tabular-nums">{props.size}</span>
      <button className={btn} onClick={() => props.onSize(Math.min(30, props.size + 1))} aria-label="Tăng cỡ chữ">
        A+
      </button>
      <span className="ml-3 opacity-70">Nền</span>
      {THEMES.map((t) => (
        <button
          key={t.id}
          className={`${btn} ${props.theme === t.id ? "border-son bg-son text-gold-light" : ""}`}
          onClick={() => props.onTheme(t.id)}
          aria-pressed={props.theme === t.id}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

function ChapterNav({ prevHref, nextHref, storySlug }: { prevHref: string | null; nextHref: string | null; storySlug: string }) {
  return (
    <div className="flex items-center justify-center gap-2">
      <Link href={prevHref ?? "#"} className="btn-ghost" aria-disabled={!prevHref}>
        ‹ <span className="sm:hidden">Trước</span>
        <span className="hidden sm:inline">Chương trước</span>
      </Link>
      <Link href={`/truyen/${storySlug}#muc-luc`} className="btn-ghost" aria-label="Mục lục">
        ☰
      </Link>
      <Link href={nextHref ?? "#"} className="btn-ghost" aria-disabled={!nextHref}>
        <span className="sm:hidden">Sau</span>
        <span className="hidden sm:inline">Chương sau</span> ›
      </Link>
    </div>
  );
}
