"use server";

import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { SESSION_COOKIE, SESSION_DAYS, signSession } from "@/lib/session";
import { slugify } from "@/lib/text";
import { fromVnInput, nextOccurrence } from "@/lib/schedule";

export type FormState = { error?: string; ok?: string } | undefined;

// ───────────────────────── Đăng nhập ─────────────────────────

const MAX_FAILS = 5;
const FAIL_WINDOW_MIN = 15;

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const ip = await clientIp();
  const since = new Date(Date.now() - FAIL_WINDOW_MIN * 60_000);
  const fails = await prisma.loginAttempt.count({ where: { ip, createdAt: { gte: since } } });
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
    await prisma.loginAttempt.create({ data: { ip } });
    // dọn bản ghi cũ
    await prisma.loginAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 86_400_000) } } });
    return { error: "Sai tên đăng nhập hoặc mật khẩu." };
  }

  await prisma.loginAttempt.deleteMany({ where: { ip } });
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
  coverUrl: z.union([z.literal(""), z.url("Link ảnh bìa không hợp lệ")]),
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
    await prisma.chapter.update({ where: { id }, data });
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
  revalidatePath("/admin/cai-dat");
  return { ok: "Đã lưu cài đặt." };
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
