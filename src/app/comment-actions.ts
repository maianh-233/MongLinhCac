"use server";

// Bình luận của độc giả: đăng, xóa, tải thêm.
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getVerifiedUser } from "@/lib/reader-auth";
import { getSettings } from "@/lib/settings";
import {
  COMMENTS_PER_DAY,
  COMMENT_GAP_SECONDS,
  type CommentPage,
  type CommentReply,
  commentProblem,
  findBannedWord,
  getCommentPage,
  normalizeComment,
  parseBannedWords,
  toReply,
} from "@/lib/comments";

type Fail = { ok: false; error: string; needLogin?: boolean };
export type PostCommentResult = { ok: true; comment: CommentReply } | Fail;

const Id = z.number().int().positive();
const Target = z.object({ storyId: Id, chapterId: Id.nullable() });
const PostInput = Target.extend({ parentId: Id.nullable(), content: z.string().max(5000) });

export async function postComment(input: z.input<typeof PostInput>): Promise<PostCommentResult> {
  const parsed = PostInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Dữ liệu không hợp lệ." };
  const { storyId, chapterId, parentId } = parsed.data;

  // getVerifiedUser đã loại tài khoản bị khóa, chưa xác minh, hoặc phiên cũ
  const user = await getVerifiedUser();
  if (!user) return { ok: false, error: "Đăng nhập để bình luận.", needLogin: true };

  const content = normalizeComment(parsed.data.content);
  const problem = commentProblem(content);
  if (problem) return { ok: false, error: problem };

  const banned = findBannedWord(content, parseBannedWords((await getSettings()).bannedWords));
  if (banned) return { ok: false, error: `Bình luận có từ không phù hợp (“${banned}”). Bạn sửa lại giúp nhé.` };

  // Chương phải thuộc truyện; câu trả lời phải trả lời một bình luận gốc của cùng truyện/chương
  if (chapterId) {
    const ch = await prisma.chapter.findUnique({ where: { id: chapterId }, select: { storyId: true } });
    if (ch?.storyId !== storyId) return { ok: false, error: "Không tìm thấy chương." };
  } else if (!(await prisma.story.findUnique({ where: { id: storyId }, select: { id: true } }))) {
    return { ok: false, error: "Không tìm thấy truyện." };
  }
  if (parentId) {
    const parent = await prisma.comment.findUnique({
      where: { id: parentId },
      select: { storyId: true, chapterId: true, parentId: true, hiddenAt: true, deletedAt: true, removedAt: true },
    });
    if (
      !parent ||
      parent.storyId !== storyId ||
      parent.chapterId !== chapterId ||
      parent.parentId !== null ||
      parent.hiddenAt ||
      parent.deletedAt ||
      parent.removedAt
    ) {
      return { ok: false, error: "Bình luận bạn trả lời không còn nữa." };
    }
  }

  const result = await prisma.$transaction(async (tx) => {
    // Khóa theo tài khoản: hai lần gửi cùng lúc phải chạy lần lượt, không lách được giới hạn
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${7_401}::int, ${user.id}::int)`;
    const now = Date.now();
    const last = await tx.comment.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });
    const wait = last ? Math.ceil(COMMENT_GAP_SECONDS - (now - last.createdAt.getTime()) / 1000) : 0;
    if (wait > 0) return { error: `Bạn bình luận nhanh quá, chờ ${wait} giây nữa nhé.` };
    const today = await tx.comment.count({ where: { userId: user.id, createdAt: { gte: new Date(now - 86_400_000) } } });
    if (today >= COMMENTS_PER_DAY) return { error: `Mỗi ngày tối đa ${COMMENTS_PER_DAY} bình luận. Mai quay lại nhé!` };

    return {
      row: await tx.comment.create({
        data: { storyId, chapterId, parentId, userId: user.id, content },
        select: { id: true, content: true, createdAt: true, userId: true, user: { select: { name: true } } },
      }),
    };
  });
  if (!("row" in result) || !result.row) return { ok: false, error: result.error ?? "Không gửi được." };

  return { ok: true, comment: toReply(result.row, user.id) };
}

/** Người viết tự xóa bình luận của mình (xóa mềm: còn câu trả lời thì hiện "Bình luận đã bị xóa"). */
export async function deleteComment(id: number): Promise<{ ok: true } | Fail> {
  if (!Id.safeParse(id).success) return { ok: false, error: "Dữ liệu không hợp lệ." };
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Đăng nhập để xóa bình luận.", needLogin: true };
  const { count } = await prisma.comment.updateMany({
    where: { id, userId: user.id, deletedAt: null, removedAt: null },
    data: { deletedAt: new Date() },
  });
  return count ? { ok: true } : { ok: false, error: "Không xóa được bình luận này." };
}

/** Nút "Xem thêm": trang tiếp theo, lấy các bình luận có id nhỏ hơn cursor. */
export async function loadMoreComments(input: z.input<typeof Target> & { cursor: number }): Promise<CommentPage> {
  const parsed = Target.extend({ cursor: Id }).safeParse(input);
  if (!parsed.success) return { items: [], nextCursor: null };
  const user = await getCurrentUser();
  const { storyId, chapterId, cursor } = parsed.data;
  return getCommentPage(storyId, chapterId, user?.id ?? null, cursor);
}
