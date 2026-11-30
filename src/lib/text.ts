/** Bỏ dấu tiếng Việt và tạo slug: "Mộng Linh Các" -> "mong-linh-cac" */
export function slugify(input: string) {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Tách nội dung chương thành các đoạn (mỗi dòng không rỗng là một đoạn). */
export function toParagraphs(content: string) {
  return content
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((p) => p.trim())
    .filter(Boolean);
}

/**
 * Chia một đoạn thành các câu ngắn để đọc bằng giọng nói.
 * Trình duyệt hay bị ngắt khi đọc câu quá dài, nên mỗi mẩu giữ dưới ~220 ký tự.
 */
export function toSpeechChunks(paragraph: string, max = 220) {
  const sentences = paragraph.match(/[^.!?…;:]+[.!?…;:]*["”’)\]]*\s*/g) ?? [paragraph];
  const chunks: string[] = [];
  let current = "";
  for (const s of sentences) {
    if ((current + s).length > max && current) {
      chunks.push(current.trim());
      current = "";
    }
    if (s.length > max) {
      // câu quá dài: cắt theo dấu phẩy / khoảng trắng
      const words = s.split(/(?<=,)\s+|\s+/);
      for (const w of words) {
        if ((current + " " + w).length > max && current) {
          chunks.push(current.trim());
          current = "";
        }
        current += (current ? " " : "") + w;
      }
    } else {
      current += s;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

/** Ngày hiện tại theo giờ Việt Nam, dạng YYYY-MM-DD */
export function vnDate(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(d);
}

export function chapterPath(slug: string, number: number) {
  return `/truyen/${slug}/chuong-${number}`;
}

export const STATUS_LABEL = { ONGOING: "Đang ra", COMPLETED: "Hoàn thành" } as const;

/** Thẻ truyện chỉ hiện điểm sao khi có từ ngần này lượt chấm (ít quá thì điểm không đáng tin). */
export const MIN_RATINGS_ON_CARD = 3;

/** Điểm trung bình kiểu Việt Nam, một chữ số thập phân: "4,6". Chưa ai chấm thì trả null. */
export function formatRating(sum: number, count: number) {
  if (count <= 0) return null;
  return (sum / count).toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
