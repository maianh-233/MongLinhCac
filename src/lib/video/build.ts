// Lắp ráp video ngay trong trình duyệt: giọng đọc (lấy từ /api/admin/tts) + khung cảnh vẽ bằng canvas → file MP4.
// File MP4 chỉ nằm trong bộ nhớ của tab: tải về hoặc đóng tab là xong, không lưu lên server.
import {
  AudioBufferSource,
  BufferTarget,
  CanvasSource,
  Mp4OutputFormat,
  Output,
  canEncodeVideo,
  getFirstEncodableAudioCodec,
} from "mediabunny";
import { toParagraphs, toSpeechChunks } from "@/lib/text";
import { VIDEO_H, VIDEO_W, createScene, type SceneInfo, type Segment, type SegmentKind } from "./scene";

export const FPS = 30;
const SAMPLE_RATE = 48_000;
const VIDEO_BITRATE = 3_000_000;
const TTS_BATCH = 80; // khởi động PowerShell mất ~7s, mỗi câu chỉ ~15ms: gửi nhiều câu một lần

// khoảng ngừng (giây)
const LEAD_IN = 0.5;
const PAUSE_SENTENCE = 0.3;
const PAUSE_PARAGRAPH = 0.65;
const PAUSE_TITLE = 0.9;
const TAIL = 3;

export type ScriptLine = { kind: SegmentKind; speech: string; text: string; paragraphEnd: boolean };

/** Kịch bản đọc: màn mở đầu, từng câu của chương, màn mời đọc tiếp */
export function buildScript(opts: { storyTitle: string; chapterNumber: number; chapterTitle: string; content: string; nextNumber: number | null }) {
  const label = `Chương ${opts.chapterNumber}`;
  const lines: ScriptLine[] = [
    {
      kind: "title",
      speech: `${opts.storyTitle}. ${label}${opts.chapterTitle ? `: ${opts.chapterTitle}` : ""}.`,
      text: "",
      paragraphEnd: true,
    },
  ];
  for (const p of toParagraphs(opts.content)) {
    const chunks = toSpeechChunks(p).filter((c) => /[\p{L}\p{N}]/u.test(c));
    chunks.forEach((c, i) => lines.push({ kind: "body", speech: c, text: c, paragraphEnd: i === chunks.length - 1 }));
  }
  lines.push({
    kind: "outro",
    speech: opts.nextNumber ? `Mời bạn đọc tiếp chương ${opts.nextNumber} tại Mộng Linh Các.` : "Mời bạn đọc trọn bộ tại Mộng Linh Các.",
    text: "",
    paragraphEnd: true,
  });
  return lines;
}

/** Ước lượng thời lượng (để báo trước cho người dùng): Microsoft An đọc khoảng 14 ký tự/giây ở tốc độ 1 */
export function estimateSeconds(script: ScriptLine[], rate: number) {
  const chars = script.reduce((s, l) => s + l.speech.length, 0);
  return chars / (14 * rate) + script.length * PAUSE_SENTENCE + LEAD_IN + TAIL;
}

export async function checkBrowserSupport() {
  if (typeof VideoEncoder === "undefined" || typeof OffscreenCanvas === "undefined") return { ok: false as const };
  const [video, audio] = await Promise.all([
    canEncodeVideo("avc", { width: VIDEO_W, height: VIDEO_H, bitrate: VIDEO_BITRATE }),
    getFirstEncodableAudioCodec(["aac", "opus"], { numberOfChannels: 1, sampleRate: SAMPLE_RATE }),
  ]);
  if (!video || !audio) return { ok: false as const };
  return { ok: true as const, audioCodec: audio };
}

function base64ToBuffer(b64: string) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

/** Gọi server đọc từng câu bằng giọng Windows, trả về mỗi câu một AudioBuffer */
export async function synthesize(script: ScriptLine[], rate: number, onProgress: (done: number) => void, signal: AbortSignal) {
  const decoder = new OfflineAudioContext(1, 1, SAMPLE_RATE);
  const buffers: AudioBuffer[] = [];
  for (let i = 0; i < script.length; i += TTS_BATCH) {
    const texts = script.slice(i, i + TTS_BATCH).map((l) => l.speech);
    const res = await fetch("/api/admin/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texts, rate }),
      signal,
    });
    const data = (await res.json().catch(() => ({}))) as { clips?: string[]; error?: string };
    if (!res.ok || !data.clips) throw new Error(data.error ?? "Không tạo được giọng đọc");
    for (const clip of data.clips) buffers.push(await decoder.decodeAudioData(base64ToBuffer(clip)));
    onProgress(buffers.length);
  }
  return buffers;
}

/** Xếp câu lên dòng thời gian */
export function layoutTimeline(script: ScriptLine[], voices: AudioBuffer[]) {
  let t = LEAD_IN;
  const segments: Segment[] = script.map((line, i) => {
    const start = t;
    const end = start + voices[i].duration;
    const next = script[i + 1];
    t = end + (line.kind === "title" || next?.kind === "outro" ? PAUSE_TITLE : line.paragraphEnd ? PAUSE_PARAGRAPH : PAUSE_SENTENCE);
    return { kind: line.kind, text: line.text, start, end };
  });
  const duration = segments[segments.length - 1].end + TAIL;
  return { segments, duration };
}

/** Trộn giọng đọc với nhạc nền (nếu có) thành một đoạn âm thanh mono */
export async function mixAudio(segments: Segment[], voices: AudioBuffer[], duration: number, music: { data: ArrayBuffer; volume: number } | null) {
  const ctx = new OfflineAudioContext(1, Math.ceil(duration * SAMPLE_RATE), SAMPLE_RATE);
  segments.forEach((s, i) => {
    const src = ctx.createBufferSource();
    src.buffer = voices[i];
    src.connect(ctx.destination);
    src.start(s.start);
  });
  if (music) {
    const buf = await ctx.decodeAudioData(music.data);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, 0);
    gain.gain.linearRampToValueAtTime(music.volume, 1.5);
    gain.gain.setValueAtTime(music.volume, Math.max(1.5, duration - 2.5));
    gain.gain.linearRampToValueAtTime(0, duration);
    src.connect(gain).connect(ctx.destination);
    src.start(0);
  }
  return ctx.startRendering();
}

/** Dựng từng khung hình lên canvas và đóng gói thành MP4 */
export async function renderVideo(opts: {
  canvas: HTMLCanvasElement;
  info: SceneInfo;
  segments: Segment[];
  audio: AudioBuffer;
  audioCodec: "aac" | "opus";
  onProgress: (fraction: number) => void;
  signal: AbortSignal;
}) {
  const { canvas, info, segments, audio, signal } = opts;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Trình duyệt không hỗ trợ canvas");
  const draw = createScene(ctx, info, segments);

  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });
  const video = new CanvasSource(canvas, { codec: "avc", bitrate: VIDEO_BITRATE, keyFrameInterval: 2 });
  const sound = new AudioBufferSource({ codec: opts.audioCodec, bitrate: 128_000 });
  output.addVideoTrack(video, { frameRate: FPS });
  output.addAudioTrack(sound);
  await output.start();

  // nạp âm thanh song song với hình để bộ ghép file xen kẽ hai luồng
  const audioDone = sound.add(audio).then(() => sound.close());
  audioDone.catch(() => {}); // lỗi (nếu có) được ném ra ở `await audioDone` bên dưới
  try {
    const frames = Math.ceil(info.duration * FPS);
    for (let f = 0; f < frames; f++) {
      if (signal.aborted) throw new DOMException("Đã hủy", "AbortError");
      const t = f / FPS;
      draw(t);
      await video.add(t, 1 / FPS);
      if (f % 15 === 0) opts.onProgress(f / frames);
    }
    video.close();
    await audioDone;
    await output.finalize();
  } catch (err) {
    if (output.state !== "finalized" && output.state !== "canceled") await output.cancel();
    throw err;
  }
  opts.onProgress(1);
  if (!target.buffer) throw new Error("Không ghép được video");
  return new Blob([target.buffer], { type: "video/mp4" });
}
