/**
 * Giọng đọc làm video lấy từ Windows (Microsoft An), nên chỉ có khi server chạy trên Windows,
 * tức là khi chủ web chạy `npm run dev` trên máy nhà. Trên Vercel (Linux) luôn là false.
 */
export function canMakeVideo() {
  return process.platform === "win32";
}
