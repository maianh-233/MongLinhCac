# Mộng Linh Các 📚🎧

Web đọc truyện chữ phong cách cổ trang, có **nghe audio** từng chương bằng giọng đọc của trình duyệt. Chủ web đăng truyện trong trang **quản trị** (chỉ có một tài khoản).

Web sống nhờ **link tiếp thị liên kết Shopee**: mỗi lần mở một chương, độc giả thấy một hộp thoại mời bấm link Shopee. Link mở ở tab mới; quay lại là chương đó được mở khóa để đọc hoặc nghe.

---

## Tính năng

### Độc giả (đọc và nghe không cần đăng ký)

- Kho truyện: tìm theo tên/tác giả (gõ không dấu cũng được), lọc theo thể loại, phân trang.
- Trang truyện: bìa, tác giả, tình trạng, giới thiệu, mục lục, nút "Đọc từ đầu" và "Đọc tiếp chương X" (nhớ chương đang đọc dở).
- Trang đọc chương: bảng "Aa" chỉnh cỡ chữ, nền (Giấy / Trắng / Đêm), kiểu chữ có chân / không chân, giãn dòng, độ rộng cột chữ; chương trước/sau; ngăn kéo mục lục tìm được theo số hoặc tên chương.
- **Tài khoản độc giả** (`/dang-ky`, `/dang-nhap`, `/tai-khoan`): đăng ký bằng email + mật khẩu, xác minh bằng mã OTP 6 số gửi qua email, quên mật khẩu tự lấy lại bằng OTP. Phiên đăng nhập là JWT trong cookie httpOnly. Cần tài khoản để chấm sao và bình luận.
- **Cổng Shopee**: mỗi lần bấm link chỉ mở khóa **đúng 1 chương** (giữ trong 24 giờ, đổi được trong admin). Mở chương khác thì hộp thoại hiện lại.
- **Nghe audio**: phát / tạm dừng / dừng / đoạn trước / đoạn sau, tốc độ 0.75x–2x, tô sáng đoạn đang đọc, tự cuộn theo, **đọc hết chương thì tự sang chương sau** (chương sau chưa mở khóa thì hiện hộp thoại, bấm xong tự đọc tiếp).
- Trang **Giới thiệu** giải thích vì sao có link Shopee, kèm câu hỏi thường gặp.

### Quản trị (`/admin`)

- Đăng nhập bằng tài khoản trong biến môi trường; sai 5 lần thì khóa 15 phút.
- **Tổng quan**: số truyện, số chương, tổng lượt đọc, lượt bấm link, biểu đồ lượt đọc 14 ngày, tỉ lệ bấm theo ngày / 7 ngày / 30 ngày, truyện đọc nhiều, lịch đăng sắp tới.
- **Truyện & chương**: thêm, sửa, xóa; "Lưu & thêm chương tiếp" để nhập nhanh nhiều chương.
- **Lịch đăng văn án** lên Facebook / TikTok:
  - Chọn truyện, nền tảng, giờ đăng, lặp lại (không / hằng ngày / hằng tuần), ghi chú đăng ở trang nào.
  - Nút **Tự soạn văn án** tạo sẵn bài đăng từ thông tin truyện (mẫu riêng cho Facebook và TikTok, có hashtag).
  - Nhắc việc: menu hiện số bài đến hạn, hộp nhắc ở góc màn hình, và **thông báo của trình duyệt đúng giờ đăng** khi đang mở trang admin.
  - Nút "Sao chép văn án", "Mở Facebook / TikTok Studio", "Đã đăng" (lịch lặp sẽ tự tạo lần kế tiếp).
  - Web chỉ nhắc và soạn sẵn, **không tự đăng** (tự đăng cần API của Facebook/TikTok, phải xin duyệt).
- **Link Shopee**: thêm nhiều link, bật/tắt từng link, xem lượt bấm. Mỗi lần mở chương, web chọn ngẫu nhiên một link đang bật.
- **Truyện đề cử**: bấm ghim ở danh sách truyện, truyện hiện ở mục "Truyện đề cử" đầu trang chủ (6 truyện ghim mới nhất).
- **Cài đặt**:
  - Cổng Shopee: bật/tắt, số chương đầu không cần bấm link (mặc định 0), số giờ giữ mở khóa.
  - **Thông báo chạy chữ** trên đầu mọi trang độc giả (kèm link tùy chọn). Độc giả bấm ✕ để ẩn, đổi nội dung thì hiện lại.
  - **Giao diện ngày lễ**: admin **tự chọn bật**, web không tự bật theo lịch. Có Tết (hoa mai vàng), Valentine, 8/3, 1/6, Thất Tịch, Vu Lan, Trung Thu (trăng vàng, mây, đèn lồng), 20/10, Halloween, siêu sale ngày đôi, Giáng sinh, Tết Dương lịch. Gồm tranh ở đầu trang, băng lời chúc ở trang chủ, hiệu ứng rơi (tắt được; không hiện ở trang đọc chương).

---

## Công nghệ

| Phần | Lựa chọn |
|---|---|
| Ngôn ngữ / framework | TypeScript, **Next.js 16** (App Router, Server Actions) |
| Giao diện | Tailwind CSS 4, font Be Vietnam Pro + Noto Serif, icon `lucide-react` |
| Database | PostgreSQL + **Prisma 7** (trên máy: Docker; khi chạy thật: Neon miễn phí) |
| Đăng nhập admin | Cookie JWT (`jose`) + mật khẩu băm `bcryptjs` |
| Nghe audio | Web Speech API của trình duyệt (miễn phí, không cần server) |
| Hosting | **Vercel** (miễn phí) |

---

## Chạy trên máy

Cần: **Node.js 20+** và **Docker Desktop**.

```bash
npm install                        # cài thư viện (tự sinh Prisma client)
docker compose up -d               # bật PostgreSQL ở cổng 54329
cp .env.example .env               # rồi điền các biến bên dưới
npm run hash-password -- "mat-khau-cua-ban"   # dán kết quả vào ADMIN_PASSWORD_HASH
npm run db:migrate                 # tạo bảng
npm run db:seed                    # (tùy chọn) 2 truyện mẫu + 1 link Shopee mẫu
npm run dev                        # mở http://localhost:3000, admin ở /admin
```

### Biến môi trường

| Tên | Ý nghĩa |
|---|---|
| `DATABASE_URL` | Chuỗi kết nối PostgreSQL |
| `ADMIN_USERNAME` | Tên đăng nhập admin |
| `ADMIN_PASSWORD_HASH` | Kết quả của `npm run hash-password -- "..."` |
| `SESSION_SECRET` | Chuỗi ngẫu nhiên ≥ 32 ký tự. Tạo: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `NEXT_PUBLIC_SITE_URL` | Địa chỉ web, ví dụ `https://monglinhcac.vercel.app` (dùng cho sitemap và link trong văn án) |
| `SMTP_HOST`, `SMTP_PORT` | Máy chủ gửi email OTP. Gmail: `smtp.gmail.com`, `465` |
| `SMTP_USER`, `SMTP_PASS` | Địa chỉ Gmail và **Mật khẩu ứng dụng** (xem bên dưới). Chạy trên máy mà để trống thì mã OTP được in ra cửa sổ `npm run dev` |
| `MAIL_FROM` | Không bắt buộc. Tên người gửi, ví dụ `Mộng Linh Các <ten@gmail.com>` |

#### Lấy "Mật khẩu ứng dụng" Gmail để gửi mã OTP

1. Nên tạo một Gmail riêng cho web (không dùng Gmail cá nhân).
2. Vào <https://myaccount.google.com/security> → bật **Xác minh 2 bước**.
3. Vào <https://myaccount.google.com/apppasswords> → đặt tên (ví dụ `monglinhcac`) → **Tạo** → copy 16 ký tự (bỏ dấu cách) vào `SMTP_PASS`.
4. Gmail cho gửi khoảng 500 email/ngày. Khi web đông hơn hoặc có tên miền riêng, đổi sang dịch vụ như Resend: chỉ cần sửa `src/lib/mail.ts`.

### Lệnh hữu ích

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy chế độ phát triển |
| `npm run build` / `npm start` | Build và chạy bản production |
| `npm run lint` | Kiểm tra code |
| `npm run db:migrate` | Tạo migration khi sửa `prisma/schema.prisma` |
| `npm run db:studio` | Xem/sửa dữ liệu bằng giao diện Prisma Studio |

---

## Tạo video TikTok từ chương truyện

Trong admin, mở một truyện, bấm biểu tượng 🎬 ở chương cần làm (hoặc nút **Tạo video** trong trang sửa chương).

- Giọng đọc là giọng tiếng Việt có sẵn của Windows (**Microsoft An**), chạy offline, không dùng AI. Vì vậy **chỉ dùng được khi chạy `npm run dev` trên máy Windows**. Trên Vercel, trang này chỉ hiện hướng dẫn. Muốn làm video cho truyện trên web thật thì trỏ `DATABASE_URL` trong `.env` vào database Neon.
- Video dọc 1080×1920, khung cảnh cổ phong vẽ bằng code, phụ đề khớp từng câu, cuối video mời đọc tiếp trên web. Có thể thêm nhạc nền từ máy.
- Video được dựng ngay trên trình duyệt (cần Chrome hoặc Edge). **Server không lưu**: bấm **Tải video** để lưu về máy, đóng tab là mất.
- Dựng mất khoảng 0,6 lần thời lượng video (chương 10 phút mất khoảng 6 phút).

## Deploy lên Vercel + Neon (miễn phí)

1. **Database**: tạo tài khoản ở <https://neon.tech> → tạo project (chọn vùng Singapore cho gần Việt Nam) → copy **connection string**.
2. **Code**: đẩy thư mục này lên một repo GitHub (file `.env` không bị đẩy lên).
3. **Vercel**: <https://vercel.com> → *Add New Project* → chọn repo.
4. Khai báo các biến môi trường ở bảng trên trong *Environment Variables* (`DATABASE_URL` là chuỗi của Neon).
5. Bấm **Deploy**. Script `vercel-build` tự chạy `prisma migrate deploy` để tạo bảng rồi build.
6. Vào `https://<ten-web>.vercel.app/admin`, đăng nhập, thêm link Shopee và truyện đầu tiên.

Sau đó mỗi lần push lên nhánh `main`, Vercel tự deploy lại.

---

## Cấu trúc thư mục

```text
prisma/
  schema.prisma        Bảng: Story, Chapter, AffiliateLink, DailyStat, Setting, LoginAttempt, PostSchedule
  seed.ts              Dữ liệu mẫu
src/
  app/(site)/          Trang độc giả: kho truyện, truyện, chương, giới thiệu
  app/admin/           Trang quản trị + actions.ts (mọi thao tác ghi dữ liệu)
  app/api/             /api/view (ghi lượt đọc), /api/unlock (ghi lượt bấm link)
  components/reader/   ChapterReader, ShopeeGate, AudioBar
  components/admin/    Form, biểu đồ, lịch đăng, nhắc nhở
  lib/                 prisma, phiên đăng nhập, xử lý văn bản, lịch đăng
  proxy.ts             Chặn /admin khi chưa đăng nhập
```

---

## Lưu ý

- **Điều khoản Shopee Affiliate**: đọc kỹ trước khi chạy thật. Nếu Shopee không cho phép kiểu "bấm link để đọc", tắt cổng trong *Cài đặt* và để link như lời mời ủng hộ.
- **Giọng đọc** phụ thuộc thiết bị của độc giả. Android/iPhone có sẵn giọng Việt; Windows cần cài gói giọng tiếng Việt (*Cài đặt › Thời gian & ngôn ngữ › Giọng nói*).
- **Cổng Shopee chạy trên trình duyệt**: người rành kỹ thuật có thể vượt qua. Với web truyện miễn phí thì chấp nhận được.
- **Nhắc lịch đăng** chỉ bật thông báo khi trang admin đang mở (trên máy tính hoặc điện thoại).
