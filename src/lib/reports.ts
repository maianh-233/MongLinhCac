// Báo lỗi chương: dùng chung cho trình đọc, API và trang admin (không import gì của server).

export const REPORT_REASONS = {
  MISSING_TEXT: "Thiếu chữ",
  WRONG_CONTENT: "Sai nội dung, lẫn chương",
  TYPO: "Lỗi chính tả",
  OTHER: "Khác",
} as const;

export type ReportReasonKey = keyof typeof REPORT_REASONS;

export const REPORT_NOTE_MAX = 500;
/** Mỗi IP chỉ báo một lần cho mỗi chương trong khoảng này */
export const REPORT_DEDUPE_HOURS = 24;
/** Mỗi IP tối đa ngần này báo lỗi mỗi giờ */
export const REPORTS_PER_HOUR = 10;
