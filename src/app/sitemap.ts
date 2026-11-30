import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { chapterPath } from "@/lib/text";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const stories = await prisma.story.findMany({
    select: { slug: true, updatedAt: true, chapters: { select: { number: true, updatedAt: true } } },
  });
  return [
    { url: `${base}/`, changeFrequency: "daily" },
    { url: `${base}/bang-xep-hang`, changeFrequency: "daily" },
    { url: `${base}/gioi-thieu`, changeFrequency: "monthly" },
    ...stories.flatMap((s) => [
      { url: `${base}/truyen/${s.slug}`, lastModified: s.updatedAt },
      ...s.chapters.map((c) => ({ url: `${base}${chapterPath(s.slug, c.number)}`, lastModified: c.updatedAt })),
    ]),
  ];
}
