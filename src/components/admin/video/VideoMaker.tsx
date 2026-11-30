"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Clapperboard, Download, Music, RotateCcw, Square, TriangleAlert } from "lucide-react";
import { storageKeys, useStorage, writeStorage } from "@/hooks/useStorage";
import { createScene, loadVideoFonts, VIDEO_H, VIDEO_W } from "@/lib/video/scene";
import {
  buildScript,
  checkBrowserSupport,
  estimateSeconds,
  layoutTimeline,
  mixAudio,
  renderVideo,
  synthesize,
} from "@/lib/video/build";

type Props = {
  storyTitle: string;
  slug: string;
  chapterNumber: number;
  chapterTitle: string;
  content: string;
  nextNumber: number | null;
  defaultDomain: string;
};

type Phase =
  | { step: "idle" }
  | { step: "voice"; done: number; total: number }
  | { step: "mix" }
  | { step: "render"; fraction: number; secondsLeft: number | null }
  | { step: "done"; url: string; size: number; seconds: number }
  | { step: "error"; message: string };

const RATES = [0.9, 1, 1.1, 1.2, 1.3];

function formatDuration(sec: number) {
  const s = Math.round(sec);
  return `${Math.floor(s / 60)} phút ${String(s % 60).padStart(2, "0")} giây`;
}

export function VideoMaker(props: Props) {
  const { storyTitle, slug, chapterNumber, chapterTitle, content, nextNumber, defaultDomain } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [phase, setPhase] = useState<Phase>({ step: "idle" });
  const [rate, setRate] = useState(1);
  const [music, setMusic] = useState<File | null>(null);
  const [musicVolume, setMusicVolume] = useState(0.12);
  const [fonts, setFonts] = useState<{ serif: string; sans: string } | null>(null);
  const [support, setSupport] = useState<"checking" | "ok" | "no">("checking");
  const audioCodecRef = useRef<"aac" | "opus">("aac");

  const storedDomain = useStorage(storageKeys.videoDomain);
  const domain = storedDomain ?? defaultDomain;

  const script = useMemo(
    () => buildScript({ storyTitle, chapterNumber, chapterTitle, content, nextNumber }),
    [storyTitle, chapterNumber, chapterTitle, content, nextNumber],
  );
  const sentenceCount = script.filter((l) => l.kind === "body").length;
  const info = useMemo(
    () =>
      fonts && {
        storyTitle,
        chapterLabel: `Chương ${chapterNumber}`,
        chapterTitle,
        outroHeadline: nextNumber ? `Đọc tiếp Chương ${nextNumber}` : "Đọc trọn bộ",
        domain: domain.trim(),
        fonts,
      },
    [fonts, storyTitle, chapterNumber, chapterTitle, nextNumber, domain],
  );

  const busy = phase.step === "voice" || phase.step === "mix" || phase.step === "render";
  const hasVideo = phase.step === "done";

  useEffect(() => {
    loadVideoFonts().then(setFonts);
    checkBrowserSupport().then((r) => {
      if (r.ok) audioCodecRef.current = r.audioCodec as "aac" | "opus";
      setSupport(r.ok ? "ok" : "no");
    });
  }, []);

  // xem trước bố cục bằng câu đầu tiên của chương
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx || !info || busy || hasVideo) return;
    const first = script.find((l) => l.kind === "body")?.text ?? "";
    createScene(ctx, { ...info, duration: 4 }, [{ kind: "body", text: first, start: 0, end: 99 }])(2);
  }, [info, script, busy, hasVideo]);

  // cảnh báo khi đóng tab lúc đang dựng hoặc chưa tải video
  useEffect(() => {
    if (!busy && !hasVideo) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [busy, hasVideo]);

  // giải phóng bộ nhớ của video cũ
  const videoUrl = phase.step === "done" ? phase.url : null;
  useEffect(() => () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
  }, [videoUrl]);

  async function start() {
    const canvas = canvasRef.current;
    if (!canvas || !info) return;
    const abort = new AbortController();
    abortRef.current = abort;
    try {
      setPhase({ step: "voice", done: 0, total: script.length });
      const voices = await synthesize(script, rate, (done) => setPhase({ step: "voice", done, total: script.length }), abort.signal);

      setPhase({ step: "mix" });
      const { segments, duration } = layoutTimeline(script, voices);
      const audio = await mixAudio(segments, voices, duration, music ? { data: await music.arrayBuffer(), volume: musicVolume } : null);

      const startedAt = Date.now();
      setPhase({ step: "render", fraction: 0, secondsLeft: null });
      const blob = await renderVideo({
        canvas,
        info: { ...info, duration },
        segments,
        audio,
        audioCodec: audioCodecRef.current,
        onProgress: (fraction) => {
          const elapsed = (Date.now() - startedAt) / 1000;
          setPhase({ step: "render", fraction, secondsLeft: fraction > 0.02 ? (elapsed / fraction) * (1 - fraction) : null });
        },
        signal: abort.signal,
      });
      setPhase({ step: "done", url: URL.createObjectURL(blob), size: blob.size, seconds: duration });
    } catch (err) {
      if (abort.signal.aborted) setPhase({ step: "idle" });
      else setPhase({ step: "error", message: err instanceof Error ? err.message : "Có lỗi khi tạo video" });
    } finally {
      abortRef.current = null;
    }
  }

  const fileName = `${slug}-chuong-${chapterNumber}.mp4`;

  return (
    <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
      <div className="mx-auto w-[300px] sm:w-[340px]">
        <div className="overflow-hidden rounded-xl border border-gold/60 bg-ink shadow-lg" style={{ aspectRatio: `${VIDEO_W} / ${VIDEO_H}` }}>
          {phase.step === "done" ? (
            <video src={phase.url} controls playsInline className="h-full w-full" />
          ) : (
            <canvas ref={canvasRef} width={VIDEO_W} height={VIDEO_H} className="h-full w-full" />
          )}
        </div>
        <p className="mt-2 text-center text-xs text-ink-soft">
          {phase.step === "done" ? "Bấm ▶ để xem lại trước khi tải" : busy ? "Khung hình đang dựng" : "Xem trước bố cục"}
        </p>
      </div>

      <div className="space-y-4">
        <div className="card space-y-4 p-5">
          <p className="text-sm text-ink-soft">
            {sentenceCount} câu · video dài khoảng <strong className="text-ink">{formatDuration(estimateSeconds(script, rate))}</strong> · khung dọc 1080×1920
            cho TikTok
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label">Tốc độ đọc</span>
              <select className="input" value={rate} onChange={(e) => setRate(Number(e.target.value))} disabled={busy}>
                {RATES.map((r) => (
                  <option key={r} value={r}>
                    {r === 1 ? "Bình thường (1×)" : `${r}×`}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label">Tên miền hiện trong video</span>
              <input
                className="input"
                value={domain}
                placeholder="monglinhcac.vercel.app"
                onChange={(e) => writeStorage(storageKeys.videoDomain, e.target.value)}
                disabled={busy}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
            <label className="block">
              <span className="label flex items-center gap-1.5">
                <Music size={15} /> Nhạc nền (không bắt buộc)
              </span>
              <input
                type="file"
                accept="audio/*"
                className="input file:mr-3 file:rounded file:border-0 file:bg-son/10 file:px-2 file:py-1 file:text-son-dark"
                onChange={(e) => setMusic(e.target.files?.[0] ?? null)}
                disabled={busy}
              />
            </label>
            <label className="block">
              <span className="label">Âm lượng nhạc: {Math.round(musicVolume * 100)}%</span>
              <input
                type="range"
                min={0.04}
                max={0.4}
                step={0.02}
                value={musicVolume}
                onChange={(e) => setMusicVolume(Number(e.target.value))}
                disabled={busy || !music}
                className="mt-3 w-full accent-son"
              />
            </label>
          </div>
          <p className="-mt-2 text-xs text-ink-soft">Nhạc chỉ được trộn ngay trên máy bạn, không tải lên server. Nên dùng nhạc không bản quyền để TikTok không tắt tiếng video.</p>

          {support === "no" ? (
            <p className="flex items-start gap-2 rounded-sm border border-son/40 bg-son/10 px-3 py-2 text-sm text-son-dark">
              <TriangleAlert size={18} className="mt-0.5 shrink-0" />
              Trình duyệt này không dựng được video MP4. Hãy mở trang bằng Chrome hoặc Edge bản mới.
            </p>
          ) : busy ? (
            <Progress phase={phase} onCancel={() => abortRef.current?.abort()} />
          ) : phase.step === "done" ? null : (
            <button className="btn-son" onClick={start} disabled={!info || support !== "ok"}>
              <Clapperboard size={18} /> Tạo video
            </button>
          )}

          {phase.step === "error" && (
            <p role="alert" className="rounded-sm border border-son/40 bg-son/10 px-3 py-2 text-sm text-son-dark">
              {phase.message}
            </p>
          )}
        </div>

        {phase.step === "done" && (
          <div className="card space-y-3 border-jade/50 p-5">
            <p className="font-semibold text-jade">
              Xong! Video dài {formatDuration(phase.seconds)}, nặng {(phase.size / 1024 / 1024).toFixed(1)} MB.
            </p>
            <p className="text-sm text-ink-soft">
              Video chỉ nằm trong tab này, server không lưu. Đóng tab, tải lại trang hoặc bấm “Làm video mới” là mất, nhớ tải về trước.
            </p>
            <div className="flex flex-wrap gap-2">
              <a href={phase.url} download={fileName} className="btn-son">
                <Download size={18} /> Tải video
              </a>
              <button className="btn-ghost" onClick={() => setPhase({ step: "idle" })}>
                <RotateCcw size={16} /> Làm video mới
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Progress({ phase, onCancel }: { phase: Phase; onCancel: () => void }) {
  let label = "";
  let fraction = 0;
  if (phase.step === "voice") {
    label = `Đang tạo giọng đọc… ${phase.done}/${phase.total} câu`;
    fraction = phase.done / phase.total;
  } else if (phase.step === "mix") {
    label = "Đang ghép âm thanh…";
    fraction = 1;
  } else if (phase.step === "render") {
    const left = phase.secondsLeft;
    label = `Đang dựng video… ${Math.floor(phase.fraction * 100)}%${left !== null ? ` · còn khoảng ${formatDuration(left)}` : ""}`;
    fraction = phase.fraction;
  }
  return (
    <div className="space-y-2" role="status">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="text-ink">{label}</span>
        <button className="btn-ghost !py-1 text-xs" onClick={onCancel}>
          <Square size={12} /> Hủy
        </button>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-paper-2">
        <div className="h-full rounded-full bg-son transition-[width]" style={{ width: `${Math.round(fraction * 100)}%` }} />
      </div>
      <p className="text-xs text-ink-soft">Cứ để tab này mở trong lúc dựng (có thể làm việc khác ở tab khác).</p>
    </div>
  );
}
