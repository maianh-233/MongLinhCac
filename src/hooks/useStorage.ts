"use client";

import { useSyncExternalStore } from "react";

const EVENT = "mlc-storage";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // trình duyệt chặn localStorage (chế độ riêng tư...)
  }
}

/** Đọc một khóa localStorage. Trả về `undefined` khi đang render trên server. */
export function useStorage(key: string): string | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => read(key),
    () => undefined,
  );
}

export function writeStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* bỏ qua */
  }
  window.dispatchEvent(new Event(EVENT));
}

export const storageKeys = {
  unlock: (chapterId: number) => `mlc:unlock:${chapterId}`,
  /** Đã báo lỗi chương này (để nút đổi thành "Đã báo lỗi, cảm ơn bạn") */
  reported: (chapterId: number) => `mlc:reported:${chapterId}`,
  progress: (slug: string) => `mlc:progress:${slug}`,
  reader: "mlc:reader",
  rate: "mlc:rate",
  noticeHidden: "mlc:notice-hidden",
  videoDomain: "mlc:video-domain",
};
