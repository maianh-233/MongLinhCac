// Giao diện ngày lễ. Admin tự chọn bật trong Cài đặt, web KHÔNG tự bật theo lịch.
// Chỉ gồm các dịp văn hóa / vui chơi, không có ngày lễ chính trị, lịch sử.

/** Kiểu hình rơi trên màn hình */
export type ParticleKind = "mai" | "sen" | "canhhong" | "tim" | "sao" | "tuyet" | "kimtuyen" | "confetti" | "doi";
/** Tranh trang trí ở đầu trang */
export type ArtKind = "mai" | "trang" | "sen" | "hong" | "tim" | "thattich" | "bongbay" | "bingo" | "sale" | "thong" | "phaohoa";

export type Festival = {
  id: string;
  name: string;
  /** Gợi ý khi nào nên bật, chỉ để admin tham khảo */
  when: string;
  greeting: string;
  /** Dòng phụ dưới lời chúc */
  sub: string;
  art: ArtKind;
  particle: ParticleKind;
};

export const FESTIVALS: Festival[] = [
  {
    id: "tet",
    name: "Tết Nguyên Đán",
    when: "Từ 23 tháng Chạp (ông Táo) đến mùng 10 tháng Giêng",
    greeting: "Cung Chúc Tân Xuân",
    sub: "Mai vàng nở rộ, vạn sự như ý, an khang thịnh vượng",
    art: "mai",
    particle: "mai",
  },
  {
    id: "valentine",
    name: "Valentine 14/2",
    when: "Khoảng 12/2 đến 15/2",
    greeting: "Valentine Ngọt Ngào",
    sub: "Đọc một chuyện tình, nghĩ về một người thương",
    art: "tim",
    particle: "tim",
  },
  {
    id: "phu-nu-8-3",
    name: "Quốc tế Phụ nữ 8/3",
    when: "Khoảng 6/3 đến 9/3",
    greeting: "Chúc Mừng Ngày 8/3",
    sub: "Gửi muôn đóa hồng đến những người phụ nữ thân yêu",
    art: "hong",
    particle: "canhhong",
  },
  {
    id: "thieu-nhi",
    name: "Quốc tế Thiếu nhi 1/6",
    when: "Khoảng 30/5 đến 2/6",
    greeting: "Ngày Hội Thiếu Nhi",
    sub: "Ai cũng từng là một đứa trẻ mê nghe kể chuyện",
    art: "bongbay",
    particle: "confetti",
  },
  {
    id: "that-tich",
    name: "Thất Tịch (Ngưu Lang Chức Nữ)",
    when: "Mùng 7 tháng 7 âm lịch",
    greeting: "Thất Tịch Tương Phùng",
    sub: "Chim Ô Thước bắc cầu, Ngưu Lang Chức Nữ gặp nhau trên sông Ngân",
    art: "thattich",
    particle: "sao",
  },
  {
    id: "vu-lan",
    name: "Lễ Vu Lan",
    when: "Mùng 10 đến rằm tháng 7 âm lịch",
    greeting: "Vu Lan Báo Hiếu",
    sub: "Nhớ ơn sinh thành, một đóa sen hồng dâng cha mẹ",
    art: "sen",
    particle: "sen",
  },
  {
    id: "trung-thu",
    name: "Tết Trung Thu",
    when: "Đầu tháng 8 âm lịch đến hết rằm (15/8 âm)",
    greeting: "Trung Thu Đoàn Viên",
    sub: "Trăng rằm vằng vặc, mây vờn đèn hoa, sum vầy bên chén trà",
    art: "trang",
    particle: "kimtuyen",
  },
  {
    id: "phu-nu-20-10",
    name: "Phụ nữ Việt Nam 20/10",
    when: "Khoảng 18/10 đến 21/10",
    greeting: "Chúc Mừng Ngày 20/10",
    sub: "Hoa thơm tặng người thương, truyện hay tặng người đọc",
    art: "hong",
    particle: "canhhong",
  },
  {
    id: "halloween",
    name: "Halloween",
    when: "Khoảng 28/10 đến 31/10",
    greeting: "Halloween Rùng Rợn",
    sub: "Đêm nay đọc truyện ma, nhớ bật đèn nhé",
    art: "bingo",
    particle: "doi",
  },
  {
    id: "sale",
    name: "Siêu sale ngày đôi (9.9, 10.10, 11.11, 12.12)",
    when: "Đúng ngày sale, có thể bật sớm 1 ngày",
    greeting: "Siêu Sale Ngày Đôi",
    sub: "Săn deal hời trên Shopee, đọc truyện miễn phí ở đây",
    art: "sale",
    particle: "confetti",
  },
  {
    id: "giang-sinh",
    name: "Giáng sinh",
    when: "Khoảng 20/12 đến 26/12",
    greeting: "Giáng Sinh An Lành",
    sub: "Tuyết rơi nhè nhẹ, chúc bạn một mùa đông ấm áp",
    art: "thong",
    particle: "tuyet",
  },
  {
    id: "nam-moi",
    name: "Tết Dương lịch",
    when: "Khoảng 30/12 đến 2/1",
    greeting: "Chúc Mừng Năm Mới",
    sub: "Pháo hoa rực trời, khởi đầu mới thật nhiều may mắn",
    art: "phaohoa",
    particle: "kimtuyen",
  },
];

export function getFestival(id: string | null | undefined): Festival | null {
  return FESTIVALS.find((f) => f.id === id) ?? null;
}
