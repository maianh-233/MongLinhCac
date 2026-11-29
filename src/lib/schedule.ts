// Tiện ích cho lịch đăng văn án. Dùng được cả ở server lẫn trình duyệt.
import { slugify } from "./text";

export type PlatformId = "FACEBOOK" | "TIKTOK";
export type RepeatId = "NONE" | "DAILY" | "WEEKLY";

export const PLATFORMS: Record<PlatformId, { label: string; color: string; openUrl: string; openLabel: string }> = {
  FACEBOOK: {
    label: "Facebook",
    color: "#1877F2",
    openUrl: "https://www.facebook.com/",
    openLabel: "Mở Facebook",
  },
  TIKTOK: {
    label: "TikTok",
    color: "#111111",
    openUrl: "https://www.tiktok.com/tiktokstudio/upload",
    openLabel: "Mở TikTok Studio",
  },
};

export const REPEAT_LABEL: Record<RepeatId, string> = {
  NONE: "Không lặp",
  DAILY: "Hằng ngày",
  WEEKLY: "Hằng tuần",
};

const VN_OFFSET_MS = 7 * 3_600_000;

/** Date -> "YYYY-MM-DDTHH:mm" theo giờ Việt Nam (cho ô datetime-local) */
export function toVnInput(d: Date) {
  return new Date(d.getTime() + VN_OFFSET_MS).toISOString().slice(0, 16);
}

/** "YYYY-MM-DDTHH:mm" (giờ Việt Nam) -> Date */
export function fromVnInput(s: string) {
  const d = new Date(`${s}:00+07:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatVnDateTime(d: Date | string) {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(d));
}

/** Lần kế tiếp của lịch lặp, luôn nằm trong tương lai */
export function nextOccurrence(from: Date, repeat: RepeatId, now = new Date()) {
  if (repeat === "NONE") return null;
  const step = (repeat === "DAILY" ? 1 : 7) * 86_400_000;
  let t = from.getTime() + step;
  while (t <= now.getTime()) t += step;
  return new Date(t);
}

export type CaptionStory = {
  title: string;
  author: string;
  description: string;
  genres: string[];
  slug: string;
};

function hashtag(s: string) {
  const words = slugify(s).split("-").filter(Boolean);
  return words.length ? "#" + words.join("") : "";
}

/** Soạn văn án mẫu cho từng nền tảng */
export function buildCaption(story: CaptionStory, platform: PlatformId, siteUrl: string) {
  const url = `${siteUrl.replace(/\/$/, "")}/truyen/${story.slug}`;
  const tags = ["#mongLinhCac", "#doctruyen", "#truyenhay", ...story.genres.map(hashtag)].filter(Boolean);
  const desc = story.description.trim();

  if (platform === "TIKTOK") {
    const short = desc.length > 150 ? desc.slice(0, 150).replace(/\s+\S*$/, "") + "…" : desc;
    return [`📜 ${story.title}`, short, `👉 Đọc & nghe miễn phí: link ở bio`, [...tags, "#booktok", "#xuhuong"].join(" ")]
      .filter(Boolean)
      .join("\n\n");
  }

  return [
    `🏮 【${story.title}】${story.author ? ` - ${story.author}` : ""}`,
    story.genres.length ? `Thể loại: ${story.genres.join(", ")}` : "",
    desc,
    `📖 Đọc và nghe audio miễn phí tại Mộng Linh Các:\n${url}`,
    tags.join(" "),
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Giờ đăng mặc định: 20:00 tối nay, hoặc tối mai nếu đã qua 20:00 */
export function defaultPostTime() {
  const vnNow = toVnInput(new Date());
  const today = `${vnNow.slice(0, 10)}T20:00`;
  if (today > vnNow) return today;
  return `${toVnInput(new Date(Date.now() + 86_400_000)).slice(0, 10)}T20:00`;
}
