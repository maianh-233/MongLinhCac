"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { SESSION_COOKIE, SESSION_DAYS, signSession } from "@/lib/session";
import { slugify } from "@/lib/text";
import { fromVnInput, nextOccurrence } from "@/lib/schedule";
import { getFestival } from "@/lib/festivals";
import { clientIp } from "@/lib/client-ip";
import { clearAttempts, countAttempts, recordAttempt } from "@/lib/rate-limit";
import { COMMENT_REMOVE_REASONS, type CommentRemoveReason } from "@/lib/comment-reasons";

export type FormState = { error?: string; ok?: string } | undefined;

// ───────────────────────── Đăng nhập ─────────────────────────

const MAX_FAILS = 5;
const FAIL_WINDOW_MIN = 15;

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const ip = await clientIp();
  const fails = await countAttempts("admin", ip, FAIL_WINDOW_MIN);
  if (fails >= MAX_FAILS) {
    return { error: `Sai quá ${MAX_FAILS} lần. Thử lại sau ${FAIL_WINDOW_MIN} phút.` };
  }

  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");
  const expectedUser = process.env.ADMIN_USERNAME;
  const hashB64 = process.env.ADMIN_PASSWORD_HASH;
  if (!expectedUser || !hashB64) return { error: "Chưa cấu hình ADMIN_USERNAME / ADMIN_PASSWORD_HASH." };

  const hash = Buffer.from(hashB64, "base64").toString("utf8");
  const passOk = await bcrypt.compare(password, hash);
  if (!passOk || username !== expectedUser) {
    await recordAttempt("admin", ip);
    return { error: "Sai tên đăng nhập hoặc mật khẩu." };
  }

  await clearAttempts("admin", ip);
  (await cookies()).set(SESSION_COOKIE, await signSession(username), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

// ───────────────────────── Truyện ─────────────────────────

const StorySchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  title: z.string().trim().min(1, "Chưa nhập tên truyện").max(200),
  slug: z.string().trim().max(80),
  author: z.string().trim().max(120),
  coverUrl: z.union([
    z.literal(""),
    z.url({ protocol: /^https?$/, error: "Link ảnh bìa không hợp lệ (phải bắt đầu bằng http:// hoặc https://)" }),
  ]),
  description: z.string().trim().max(10_000),
  genres: z.string(),
  status: z.enum(["ONGOING", "COMPLETED"]),
});

export async function saveStory(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = StorySchema.safeParse({
    id: formData.get("id") || undefined,
    title: formData.get("title"),
    slug: formData.get("slug") ?? "",
    author: formData.get("author") ?? "",
    coverUrl: String(formData.get("coverUrl") ?? "").trim(),
    description: formData.get("description") ?? "",
    genres: formData.get("genres") ?? "",
    status: formData.get("status"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, genres, ...d } = parsed.data;

  const slug = slugify(d.slug || d.title);
  if (!slug) return { error: "Không tạo được đường dẫn (slug) từ tên truyện." };
  const clash = await prisma.story.findFirst({ where: { slug, NOT: id ? { id } : undefined }, select: { id: true } });
  if (clash) return { error: `Đường dẫn "${slug}" đã có truyện khác dùng. Hãy đổi slug.` };

  const data = {
    ...d,
    slug,
    genres: [...new Set(genres.split(",").map((g) => g.trim()).filter(Boolean))],
  };

  if (id) {
    await prisma.story.update({ where: { id }, data });
    revalidatePath(`/admin/truyen/${id}`);
    return { ok: "Đã lưu truyện." };
  }
  const created = await prisma.story.create({ data });
  redirect(`/admin/truyen/${created.id}`);
}

/** Ghim / bỏ ghim truyện lên mục "Truyện đề cử" ở trang chủ */
export async function togglePin(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const story = await prisma.story.findUnique({ where: { id }, select: { pinnedAt: true } });
  if (!story) return;
  // không đụng updatedAt để truyện không nhảy lên "Mới cập nhật"
  await prisma.$executeRaw`UPDATE "Story" SET "pinnedAt" = ${story.pinnedAt ? null : new Date()} WHERE "id" = ${id}`;
  revalidatePath("/admin/truyen", "layout");
  revalidatePath("/");
}

export async function deleteStory(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (id) await prisma.story.delete({ where: { id } });
  redirect("/admin/truyen");
}

// ───────────────────────── Chương ─────────────────────────

const ChapterSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  storyId: z.coerce.number().int().positive(),
  number: z.coerce.number({ error: "Số chương không hợp lệ" }).int("Số chương phải là số nguyên").min(1, "Số chương phải từ 1"),
  title: z.string().trim().max(200),
  content: z.string().trim().min(1, "Chưa nhập nội dung chương"),
});

export async function saveChapter(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = ChapterSchema.safeParse({
    id: formData.get("id") || undefined,
    storyId: formData.get("storyId"),
    number: formData.get("number"),
    title: formData.get("title") ?? "",
    content: formData.get("content"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, storyId, ...data } = parsed.data;

  const clash = await prisma.chapter.findFirst({
    where: { storyId, number: data.number, NOT: id ? { id } : undefined },
    select: { id: true },
  });
  if (clash) return { error: `Chương ${data.number} đã tồn tại.` };

  if (id) {
    await prisma.$transaction([
      prisma.chapter.update({ where: { id }, data }),
      // Sửa chương xong thì coi như đã xử lý các báo lỗi đang mở của chương đó
      prisma.chapterReport.updateMany({
        where: { chapterId: id, status: "OPEN" },
        data: { status: "RESOLVED", resolvedAt: new Date() },
      }),
    ]);
    revalidatePath("/admin", "layout");
  } else {
    await prisma.$transaction([
      prisma.chapter.create({ data: { ...data, storyId } }),
      // đẩy truyện lên mục "mới cập nhật"
      prisma.story.update({ where: { id: storyId }, data: { updatedAt: new Date() } }),
    ]);
  }

  if (formData.get("then") === "next") redirect(`/admin/truyen/${storyId}/chuong/moi`);
  redirect(`/admin/truyen/${storyId}`);
}

export async function deleteChapter(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const storyId = Number(formData.get("storyId"));
  if (id) await prisma.chapter.delete({ where: { id } });
  redirect(`/admin/truyen/${storyId}`);
}

// ───────────────────────── Link Shopee ─────────────────────────

const LinkSchema = z.object({
  label: z.string().trim().max(120),
  url: z.url({ protocol: /^https?$/, error: "Link không hợp lệ (phải bắt đầu bằng http:// hoặc https://)" }),
});

export async function createLink(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = LinkSchema.safeParse({
    label: formData.get("label") ?? "",
    url: String(formData.get("url") ?? "").trim(),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await prisma.affiliateLink.create({ data: parsed.data });
  revalidatePath("/admin/links");
  return { ok: "Đã thêm link." };
}

export async function toggleLink(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const link = await prisma.affiliateLink.findUnique({ where: { id } });
  if (link) await prisma.affiliateLink.update({ where: { id }, data: { active: !link.active } });
  revalidatePath("/admin/links");
}

export async function deleteLink(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (id) await prisma.affiliateLink.delete({ where: { id } });
  revalidatePath("/admin/links");
}

// ───────────────────────── Cài đặt ─────────────────────────

const SettingsSchema = z.object({
  gateEnabled: z.boolean(),
  freeChapters: z.coerce.number().int().min(0, "Số chương miễn phí không được âm").max(100_000),
  unlockHours: z.coerce.number().int().min(1, "Thời gian mở khóa tối thiểu 1 giờ").max(24 * 365),
});

export async function saveSettings(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = SettingsSchema.safeParse({
    gateEnabled: formData.get("gateEnabled") === "on",
    freeChapters: formData.get("freeChapters"),
    unlockHours: formData.get("unlockHours"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await prisma.setting.upsert({ where: { id: 1 }, update: parsed.data, create: { id: 1, ...parsed.data } });
  revalidatePath("/", "layout");
  return { ok: "Đã lưu cài đặt." };
}

// ───────────────────────── Thông báo chạy chữ ─────────────────────────

const NoticeSchema = z.object({
  noticeEnabled: z.boolean(),
  noticeText: z.string().trim().max(300, "Thông báo tối đa 300 ký tự"),
  // link trong web (/truyen/...) hoặc link http(s) ngoài
  noticeUrl: z.string().refine((v) => {
    if (v === "" || /^\/(?!\/)/.test(v)) return true;
    try {
      return ["http:", "https:"].includes(new URL(v).protocol);
    } catch {
      return false;
    }
  }, "Link không hợp lệ (bắt đầu bằng https:// hoặc /)"),
});

export async function saveNotice(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = NoticeSchema.safeParse({
    noticeEnabled: formData.get("noticeEnabled") === "on",
    noticeText: formData.get("noticeText") ?? "",
    noticeUrl: String(formData.get("noticeUrl") ?? "").trim(),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (parsed.data.noticeEnabled && !parsed.data.noticeText) return { error: "Bật thông báo thì cần nhập nội dung." };
  await prisma.setting.upsert({ where: { id: 1 }, update: parsed.data, create: { id: 1, ...parsed.data } });
  revalidatePath("/", "layout");
  return { ok: parsed.data.noticeEnabled ? "Đã lưu, thông báo đang hiện trên web." : "Đã lưu, thông báo đang tắt." };
}

// ───────────────────────── Giao diện ngày lễ ─────────────────────────

const FestivalSchema = z.object({
  festival: z.string().refine((v) => v === "" || getFestival(v) !== null, "Ngày lễ không hợp lệ"),
  festivalGreeting: z.string().trim().max(80, "Lời chúc tối đa 80 ký tự"),
  festivalEffects: z.boolean(),
});

export async function saveFestival(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = FestivalSchema.safeParse({
    festival: formData.get("festival") ?? "",
    festivalGreeting: formData.get("festivalGreeting") ?? "",
    festivalEffects: formData.get("festivalEffects") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await prisma.setting.upsert({ where: { id: 1 }, update: parsed.data, create: { id: 1, ...parsed.data } });
  revalidatePath("/", "layout");
  const f = getFestival(parsed.data.festival);
  return { ok: f ? `Đã bật giao diện ${f.name}.` : "Đã tắt giao diện ngày lễ, web về giao diện thường." };
}

// ───────────────────────── Lịch đăng văn án ─────────────────────────

const PostSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  storyId: z.coerce.number().int().positive().optional(),
  platform: z.enum(["FACEBOOK", "TIKTOK"], { error: "Chọn nền tảng" }),
  scheduledAt: z.string().min(1, "Chọn ngày giờ đăng"),
  repeat: z.enum(["NONE", "DAILY", "WEEKLY"]),
  note: z.string().trim().max(300),
  caption: z.string().trim().max(5000),
});

export async function savePost(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = PostSchema.safeParse({
    id: formData.get("id") || undefined,
    storyId: formData.get("storyId") || undefined,
    platform: formData.get("platform"),
    scheduledAt: formData.get("scheduledAt") ?? "",
    repeat: formData.get("repeat") ?? "NONE",
    note: formData.get("note") ?? "",
    caption: formData.get("caption") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, scheduledAt, storyId, ...rest } = parsed.data;
  const when = fromVnInput(scheduledAt);
  if (!when) return { error: "Ngày giờ không hợp lệ" };

  const data = { ...rest, storyId: storyId ?? null, scheduledAt: when };
  if (id) await prisma.postSchedule.update({ where: { id }, data });
  else await prisma.postSchedule.create({ data });
  revalidatePath("/admin", "layout");
  redirect("/admin/lich-dang");
}

export async function markPosted(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const post = await prisma.postSchedule.findUnique({ where: { id } });
  if (!post || post.postedAt) return;
  const next = nextOccurrence(post.scheduledAt, post.repeat);
  await prisma.$transaction([
    prisma.postSchedule.update({ where: { id }, data: { postedAt: new Date() } }),
    ...(next
      ? [
          prisma.postSchedule.create({
            data: {
              storyId: post.storyId,
              platform: post.platform,
              caption: post.caption,
              note: post.note,
              repeat: post.repeat,
              scheduledAt: next,
            },
          }),
        ]
      : []),
  ]);
  revalidatePath("/admin", "layout");
}

export async function deletePost(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (id) await prisma.postSchedule.delete({ where: { id } });
  revalidatePath("/admin", "layout");
}

// ───────────────────────── Độc giả ─────────────────────────

/** Khóa / mở khóa tài khoản độc giả. Khóa thì tăng sessionVersion để đăng xuất người đó ngay. */
export async function toggleUserLock(formData: FormData) {
  await requireAdmin();
  const id = z.coerce.number().int().positive().safeParse(formData.get("id"));
  if (!id.success) return;
  const user = await prisma.user.findUnique({ where: { id: id.data }, select: { lockedAt: true } });
  if (!user) return;
  await prisma.user.update({
    where: { id: id.data },
    data: user.lockedAt ? { lockedAt: null } : { lockedAt: new Date(), sessionVersion: { increment: 1 } },
  });
  revalidatePath("/admin/doc-gia");
  revalidatePath("/admin/binh-luan");
}

// ───────────────────────── Bình luận ─────────────────────────

/** Ẩn / hiện lại một bình luận (ẩn thì độc giả không thấy nữa, câu trả lời của nó cũng mất theo). */
export async function toggleCommentHidden(formData: FormData) {
  await requireAdmin();
  const id = z.coerce.number().int().positive().safeParse(formData.get("id"));
  if (!id.success) return;
  const c = await prisma.comment.findUnique({ where: { id: id.data }, select: { hiddenAt: true } });
  if (!c) return;
  await prisma.comment.update({ where: { id: id.data }, data: { hiddenAt: c.hiddenAt ? null : new Date() } });
  revalidatePath("/admin", "layout");
}

const RemoveSchema = z.object({
  ids: z.array(z.coerce.number().int().positive()).min(1, "Chưa chọn bình luận nào").max(100, "Mỗi lần xóa tối đa 100 bình luận"),
  reason: z.enum(Object.keys(COMMENT_REMOVE_REASONS) as [CommentRemoveReason, ...CommentRemoveReason[]], {
    error: "Chọn lý do vi phạm",
  }),
});

/**
 * Xóa mềm bình luận vi phạm tiêu chuẩn (một hoặc nhiều cái cùng lúc).
 * Độc giả không thấy nữa; còn câu trả lời thì chỉ hiện dòng "đã bị gỡ do vi phạm".
 * Nội dung vẫn giữ trong DB, khôi phục được bằng restoreComment.
 */
export async function removeComments(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = RemoveSchema.safeParse({ ids: formData.getAll("ids"), reason: formData.get("reason") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { count } = await prisma.comment.updateMany({
    where: { id: { in: parsed.data.ids }, removedAt: null },
    data: { removedAt: new Date(), removedReason: parsed.data.reason },
  });
  revalidatePath("/", "layout");
  return count ? { ok: `Đã xóa ${count} bình luận.` } : { error: "Các bình luận này đã bị xóa trước đó." };
}

/** Khôi phục bình luận admin đã xóa nhầm. */
export async function restoreComment(formData: FormData) {
  await requireAdmin();
  const id = z.coerce.number().int().positive().safeParse(formData.get("id"));
  if (!id.success) return;
  await prisma.comment.updateMany({ where: { id: id.data }, data: { removedAt: null, removedReason: "" } });
  revalidatePath("/", "layout");
}

export async function saveBannedWords(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const raw = String(formData.get("bannedWords") ?? "");
  // mỗi dòng một từ, bỏ dòng trống và dòng trùng (không phân biệt hoa thường)
  const seen = new Set<string>();
  const words = raw
    .split(/\r?\n/)
    .map((w) => w.trim().replace(/\s+/g, " "))
    .filter((w) => {
      const k = w.toLowerCase();
      if (!w || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  if (words.length > 2000) return { error: "Tối đa 2000 từ cấm." };
  if (words.some((w) => w.length > 60)) return { error: "Mỗi từ cấm tối đa 60 ký tự." };
  const bannedWords = words.join("\n");
  await prisma.setting.upsert({ where: { id: 1 }, update: { bannedWords }, create: { id: 1, bannedWords } });
  revalidatePath("/admin/cai-dat");
  return { ok: words.length ? `Đã lưu ${words.length} từ cấm.` : "Đã xóa hết từ cấm." };
}

// ───────────────────────── Báo lỗi chương ─────────────────────────

/** Đánh dấu đã xử lý một báo lỗi, hoặc mở lại nếu đã xử lý. */
export async function toggleReportResolved(formData: FormData) {
  await requireAdmin();
  const id = z.coerce.number().int().positive().safeParse(formData.get("id"));
  if (!id.success) return;
  const r = await prisma.chapterReport.findUnique({ where: { id: id.data }, select: { status: true } });
  if (!r) return;
  await prisma.chapterReport.update({
    where: { id: id.data },
    data: r.status === "OPEN" ? { status: "RESOLVED", resolvedAt: new Date() } : { status: "OPEN", resolvedAt: null },
  });
  revalidatePath("/admin", "layout");
}
