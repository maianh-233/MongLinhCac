// Lý do admin xóa bình luận (xóa mềm). Mã lưu ở Comment.removedReason.
// File riêng, không dùng Prisma, để component phía trình duyệt import được.
export const COMMENT_REMOVE_REASONS = {
  spam: "Spam, quảng cáo",
  offensive: "Ngôn từ thô tục, xúc phạm",
  spoiler: "Tiết lộ nội dung (spoil)",
  harassment: "Công kích, quấy rối người khác",
  other: "Vi phạm tiêu chuẩn khác",
} as const;
export type CommentRemoveReason = keyof typeof COMMENT_REMOVE_REASONS;

export function isRemoveReason(v: string): v is CommentRemoveReason {
  return Object.hasOwn(COMMENT_REMOVE_REASONS, v);
}
