"use client";

import Link from "next/link";
import { storageKeys, useStorage } from "@/hooks/useStorage";
import { chapterPath } from "@/lib/text";

export function ContinueReading({ slug }: { slug: string }) {
  const raw = useStorage(storageKeys.progress(slug));
  if (!raw) return null;
  let n = 0;
  try {
    n = Number(JSON.parse(raw).n) || 0;
  } catch {
    return null;
  }
  if (!n) return null;
  return (
    <Link href={chapterPath(slug, n)} className="btn-ghost">
      Đọc tiếp chương {n}
    </Link>
  );
}
