# Kế hoạch triển khai — Mộng Linh Các

Đánh dấu [x] khi xong.

---

## Đã chốt (29/11/2026)

| # | Nội dung | Quyết định |
|---|---|---|
| 1 | Công nghệ | Next.js + TypeScript + Tailwind + Prisma + PostgreSQL (Neon) + Vercel |
| 2 | Cổng Shopee | Bấm link chỉ mở khóa **đúng 1 chương** (trong 24 giờ). Mở chương khác thì hộp thoại hiện lại |
| 3 | Thu tiền độc giả | **Không**: mọi chương đều đọc miễn phí, chỉ cần bấm link Shopee. Code chừa sẵn chỗ mở rộng sau này (cài đặt "số chương đầu không cần bấm link", công tắc bật/tắt cổng Shopee trong admin) |
| 4 | Thứ tự trên trang chương | Mở chương → hộp thoại hiện → độc giả bấm mở Shopee (tab mới) → quay lại thì đọc chữ hoặc bấm nghe audio |
| 5 | Nhập chương | Dán văn bản từng chương |
| 6 | Ảnh bìa | Dán URL ảnh |
| 7 | Tên miền | Dùng `*.vercel.app` trước |
| 8 | Database khi chạy trên máy | PostgreSQL trong Docker (`docker compose up -d`), khi deploy dùng Neon |

---

## Cách hoạt động của cổng Shopee

1. Độc giả mở `/truyen/ten-truyen/chuong-5`.
2. Server trả về trang chương; nội dung bị làm mờ, che bởi một hộp: "Bấm để ủng hộ web và đọc tiếp".
3. Độc giả bấm → link Shopee (chọn ngẫu nhiên trong danh sách đang bật) mở **tab mới**, đồng thời gọi `POST /api/unlock` để ghi lượt bấm.
4. Trình duyệt lưu dấu "đã mở khóa chương 5" kèm thời điểm (localStorage), nội dung hiện ra, nút nghe audio dùng được.
5. Quay lại trong 24 giờ thì không phải bấm nữa.

> Đây là cổng phía trình duyệt: người rành kỹ thuật có thể vượt qua. Với web truyện miễn phí thì chấp nhận được. Nếu muốn chặt hơn, nội dung chương chỉ được trả về sau khi gọi `/api/unlock` (giai đoạn sau).

---

## Tiến độ

### Giai đoạn 1: Khởi tạo ✅

- [x] Next.js 16 + TypeScript + Tailwind 4 + ESLint
- [x] Prisma 7 + PostgreSQL (Docker trên máy), migration đầu tiên
- [x] `.env.example`, script `hash-password`, dữ liệu mẫu (2 truyện, 1 link mẫu)

### Giai đoạn 2: Admin ✅

- [x] Đăng nhập, cookie JWT, `proxy.ts` chặn `/admin`, khóa 15 phút sau 5 lần sai
- [x] Thêm/sửa/xóa truyện (slug tiếng Việt không dấu tự tạo), chương, link Shopee
- [x] Cài đặt cổng Shopee (bật/tắt, số chương miễn phí, giờ giữ mở khóa)
- [x] Tổng quan: thẻ số liệu, biểu đồ 14 ngày, theo khoảng thời gian, truyện đọc nhiều
- [x] Giao diện admin làm lại: thanh bên có icon, thẻ, bảng, nút icon, bản điện thoại

### Giai đoạn 3: Trang độc giả ✅

- [x] Giao diện cổ trang: đỏ son, nhũ vàng, nền giấy dó, hoa văn hồi văn, con dấu triện
- [x] Kho truyện (tìm kiếm, thể loại, phân trang), trang truyện, mục lục, đọc tiếp
- [x] Trang đọc chương: cỡ chữ, nền Giấy/Trắng/Đêm, chương trước/sau
- [x] Hộp thoại Shopee mở khóa từng chương + `/api/unlock`, `/api/view`
- [x] Trang Giới thiệu, trang 404

### Giai đoạn 4: Nghe audio ✅

- [x] Đọc bằng `speechSynthesis` giọng `vi-VN`, chia câu ngắn
- [x] Phát/tạm dừng/dừng/đoạn trước/đoạn sau, tốc độ, tô sáng và tự cuộn
- [x] Tự sang chương sau; chương sau bị khóa thì mở khóa xong tự đọc tiếp
- [x] Báo khi máy không có giọng tiếng Việt

### Giai đoạn 5: Lịch đăng văn án Facebook/TikTok ✅ (thêm ngày 29/11/2026)

- [x] Bảng `PostSchedule`: truyện, nền tảng, giờ đăng, lặp lại, ghi chú, văn án
- [x] Tự soạn văn án theo mẫu từng nền tảng, nút sao chép, nút mở Facebook/TikTok Studio
- [x] Nhắc: số đến hạn trên menu, hộp nhắc, thông báo trình duyệt đúng giờ, khối trên Tổng quan
- [x] "Đã đăng" tự tạo lần kế tiếp cho lịch lặp

### Giai đoạn 6: SEO & deploy

- [x] Meta/Open Graph, `sitemap.xml`, `robots.txt` (chặn `/admin`, `/api`)
- [ ] Kiểm tra trên điện thoại thật (Android + iPhone)
- [ ] Tạo database Neon, đẩy GitHub, kết nối Vercel, khai báo biến môi trường
- [ ] Đổi mật khẩu admin thật, thêm link Shopee thật, đăng truyện đầu tiên

---

## Để sau (không làm trong bản đầu)

- Tài khoản độc giả, bình luận, đánh giá, theo dõi truyện
- Upload ảnh bìa (Cloudinary)
- Nhập chương hàng loạt từ file .txt / .docx
- Giọng đọc chất lượng cao qua dịch vụ TTS trả phí, lưu sẵn file mp3
- Mở khóa phía server (chặt hơn)
- Tự đăng bài lên Facebook/TikTok qua API (cần xin duyệt ứng dụng)
- Nhắc lịch qua email/Zalo khi không mở trang admin
