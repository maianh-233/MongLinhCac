"use client";

import { useSyncExternalStore } from "react";

function subscribe(cb: () => void) {
  if (!("speechSynthesis" in window)) return () => {};
  speechSynthesis.addEventListener("voiceschanged", cb);
  return () => speechSynthesis.removeEventListener("voiceschanged", cb);
}

function findVoice() {
  if (!("speechSynthesis" in window)) return null;
  return speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().replace("_", "-").startsWith("vi")) ?? null;
}

/**
 * Trạng thái giọng đọc tiếng Việt của máy:
 * - "server": đang render trên server
 * - "unsupported": trình duyệt không hỗ trợ đọc
 * - "none": có hỗ trợ nhưng máy chưa có giọng tiếng Việt
 * - còn lại: tên giọng tiếng Việt tìm được
 */
export function useVietnameseVoiceName(): string {
  return useSyncExternalStore(
    subscribe,
    () => {
      if (!("speechSynthesis" in window)) return "unsupported";
      return findVoice()?.voiceURI ?? "none";
    },
    () => "server",
  );
}

export function getVoiceByUri(uri: string) {
  if (!("speechSynthesis" in window)) return null;
  return speechSynthesis.getVoices().find((v) => v.voiceURI === uri) ?? null;
}
