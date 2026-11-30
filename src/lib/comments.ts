// Bình luận: truy vấn danh sách, kiểm tra nội dung, lọc từ cấm.
import { prisma } from "./prisma";

export const COMMENTS_PER_PAGE = 20;
export const COMMENT_MAX = 1000;
/** Mỗi tài khoản phải chờ ngần này giây giữa hai bình luận */
export const COMMENT_GAP_SECONDS = 20;
export const COMMENTS_PER_DAY = 50;
/** Số câu trả lời tối đa trả về cho mỗi bình luận (1 cấp nên thường rất ít) */
const MAX_REPLIES = 100;

export type CommentReply = {
  id: number;
  name: string;
  createdAt: string;
  content: string;
  mine: boolean;
};

export type CommentItem = Omit<CommentReply, "content"> & {
  /** null = người viết đã xóa (hoặc admin đã gỡ) nhưng vẫn còn câu trả lời */
  content: string | null;
  /** true = admin gỡ vì vi phạm (chỉ có nghĩa khi content = null) */
  removed?: boolean;
  replies: CommentReply[];
};

export type CommentPage = { items: CommentItem[]; nextCursor: number | null };

export { COMMENT_REMOVE_REASONS, type CommentRemoveReason } from "./comment-reasons";

/** Bình luận độc giả còn thấy được: không bị ẩn, không bị người viết xóa, không bị admin gỡ */
export const visibleComment = { hiddenAt: null, deletedAt: null, removedAt: null } as const;
const visibleReply = visibleComment;

/**
 * Một trang bình luận gốc (mới nhất lên đầu) kèm câu trả lời (cũ nhất lên đầu).
 * Bình luận admin ẩn thì không hiện. Bình luận đã xóa chỉ còn hiện (dạng "đã bị xóa") khi còn câu trả lời.
 * Phân trang bằng cursor `id`: trang sau lấy các id nhỏ hơn cursor.
 */
export async function getCommentPage(
  storyId: number,
  chapterId: number | null,
  viewerId: number | null,
  cursor?: number,
): Promise<CommentPage> {
  const rows = await prisma.comment.findMany({
    where: {
      storyId,
      chapterId,
      parentId: null,
      hiddenAt: null,
      // đã xóa / đã gỡ thì chỉ còn giữ chỗ khi còn câu trả lời
      OR: [{ deletedAt: null, removedAt: null }, { replies: { some: visibleReply } }],
      ...(cursor && { id: { lt: cursor } }),
    },
    orderBy: { id: "desc" },
    take: COMMENTS_PER_PAGE + 1,
    select: {
      id: true,
      content: true,
      createdAt: true,
      deletedAt: true,
      removedAt: true,
      userId: true,
      user: { select: { name: true } },
      replies: {
        where: visibleReply,
        orderBy: { id: "asc" },
        take: MAX_REPLIES,
        select: { id: true, content: true, createdAt: true, userId: true, user: { select: { name: true } } },
      },
    },
  });
  const hasMore = rows.length > COMMENTS_PER_PAGE;
  const page = hasMore ? rows.slice(0, COMMENTS_PER_PAGE) : rows;
  return {
    items: page.map((c) => {
      const gone = !!(c.deletedAt || c.removedAt);
      return {
        id: c.id,
        name: gone ? "" : c.user.name,
        createdAt: c.createdAt.toISOString(),
        content: gone ? null : c.content,
        removed: !!c.removedAt,
        mine: !gone && c.userId === viewerId,
        replies: c.replies.map((r) => toReply(r, viewerId)),
      };
    }),
    nextCursor: hasMore ? page[page.length - 1].id : null,
  };
}

export function toReply(
  r: { id: number; content: string; createdAt: Date; userId: number; user: { name: string } },
  viewerId: number | null,
): CommentReply {
  return { id: r.id, name: r.user.name, createdAt: r.createdAt.toISOString(), content: r.content, mine: r.userId === viewerId };
}

/** Số bình luận đang hiện của cả truyện (gồm cả các chương). */
export function countStoryComments(storyId: number) {
  return prisma.comment.count({ where: { storyId, ...visibleComment } });
}

// ───────────────────────── Kiểm tra nội dung ─────────────────────────

/** Chuẩn hóa: bỏ khoảng trắng đầu/cuối mỗi dòng, gộp quá 2 dòng trống liên tiếp, bỏ ký tự điều khiển. */
export function normalizeComment(raw: string) {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u2064\ufeff]/g, "")
    .split("\n")
    .map((l) => l.trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Trả về câu báo lỗi, hoặc null nếu nội dung dùng được. */
export function commentProblem(content: string): string | null {
  if (!content) return "Bạn chưa viết gì.";
  if ([...content].length > COMMENT_MAX) return `Bình luận tối đa ${COMMENT_MAX} ký tự.`;
  const compact = [...content.replace(/\s+/g, "").toLowerCase()];
  if (compact.length === 0) return "Bạn chưa viết gì.";
  // "aaaaaa", "......", "?" — chỉ gõ lặp một ký tự
  if (compact.every((c) => c === compact[0])) return "Bình luận cần có nội dung rõ ràng hơn.";
  return null;
}

// ───────────────────────── Từ cấm ─────────────────────────

const hasMark = (s: string) => s !== stripMarks(s);

function stripMarks(s: string) {
  return s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
}

function tokens(s: string) {
  return s.toLowerCase().normalize("NFC").match(/[\p{L}\p{N}]+/gu) ?? [];
}

/** Danh sách từ cấm trong Cài đặt (mỗi dòng một từ/cụm từ), đã tách thành từng tiếng. */
export function parseBannedWords(text: string) {
  return text
    .split("\n")
    .map((line) => tokens(line))
    .filter((t) => t.length > 0);
}

/**
 * Tìm từ cấm trong bình luận, trả về đoạn bị dính (theo đúng chữ người viết gõ) hoặc null.
 * So theo từng tiếng (không bắt chữ nằm lọt trong từ khác) và không phân biệt hoa thường.
 * Về dấu: tiếng trong bình luận gõ **không dấu** thì so không dấu ("dan" dính "đần"),
 * còn đã gõ có dấu thì phải khớp đúng dấu ("ngủ" không dính "ngu").
 */
export function findBannedWord(content: string, banned: string[][]): string | null {
  if (banned.length === 0) return null;
  const words = tokens(content).map((w) => ({ w, bare: stripMarks(w), marked: hasMark(w) }));
  for (const phrase of banned) {
    const bare = phrase.map(stripMarks);
    for (let i = 0; i + phrase.length <= words.length; i++) {
      const ok = phrase.every((p, j) => {
        const t = words[i + j];
        return t.w === p || (!t.marked && t.bare === bare[j]);
      });
      if (ok) return words.slice(i, i + phrase.length).map((t) => t.w).join(" ");
    }
  }
  return null;
}
