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
| 9 | Tài khoản độc giả | Email + mật khẩu, phiên đăng nhập bằng **JWT** trong cookie httpOnly, xác minh và lấy lại mật khẩu bằng OTP qua email (Gmail SMTP). Phải có tài khoản mới chấm sao và bình luận được. Bình luận hiện ngay, admin ẩn hoặc khóa sau |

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

### Giai đoạn 5b: Thông báo, đề cử, giao diện ngày lễ ✅ (thêm ngày 29/11/2026)

- [x] Thông báo chạy chữ trên đầu trang độc giả, có link, độc giả ẩn được
- [x] Ghim truyện lên mục "Truyện đề cử" trang chủ
- [x] Giao diện ngày lễ do admin tự bật (không tự động), chỉ các dịp văn hóa / vui chơi, không có lễ chính trị, lịch sử

### Giai đoạn 6: SEO & deploy

- [x] Meta/Open Graph, `sitemap.xml`, `robots.txt` (chặn `/admin`, `/api`)
- [ ] Kiểm tra trên điện thoại thật (Android + iPhone)
- [ ] Tạo database Neon, đẩy GitHub, kết nối Vercel, khai báo biến môi trường
- [ ] Đổi mật khẩu admin thật, thêm link Shopee thật, đăng truyện đầu tiên

### Giai đoạn 7: Tài khoản độc giả và thêm chức năng đọc (lập kế hoạch ngày 29/11/2026)

Không dùng socket/realtime: dữ liệu mới hiện khi tải lại hoặc chuyển trang. Thứ tự làm:

| Bước | Phần | Cần tài khoản? |
|---|---|---|
| 7.0 | Database + dùng chung | |
| 7.1 | Tùy chỉnh khi đọc | Không |
| 7.2 | Mục lục trong lúc đọc | Không |
| 7.3 | Tài khoản độc giả + OTP email | |
| 7.4 | Đánh giá sao | **Có** |
| 7.5 | Bình luận | **Có** |
| 7.6 | Báo lỗi chương | Không (đã đăng nhập thì gắn tên người báo) |
| 7.7 | Truyện tương tự | Không |
| 7.8 | Bảng xếp hạng | Không |

#### 7.0 Database: gộp vào **một migration**

```prisma
model Story {
  // ... thêm:
  ratingSum   Int @default(0)   // tổng số sao, để StoryCard không phải tính lại
  ratingCount Int @default(0)   // số lượt chấm
  ratings     Rating[]
  comments    Comment[]
  dailyStats  StoryDailyStat[]
}

model Chapter {
  // ... thêm:
  comments Comment[]
  reports  ChapterReport[]
}

model Setting {
  // ... thêm:
  /// Từ cấm trong bình luận, mỗi dòng một từ
  bannedWords String @default("")
}

model LoginAttempt {
  // ... thêm, để dùng chung cho admin và độc giả:
  scope String @default("admin")   // "admin" | "reader" | "otp"
  @@index([scope, ip, createdAt])
}

/// Tài khoản độc giả
model User {
  id              Int       @id @default(autoincrement())
  email           String    @unique   // luôn lưu chữ thường, đã trim
  name            String              // tên hiển thị 2–30 ký tự, KHÔNG bao giờ hiện email ra ngoài
  passwordHash    String
  emailVerifiedAt DateTime?           // null = chưa nhập OTP
  lockedAt        DateTime?           // admin khóa
  /// Tăng lên khi đổi mật khẩu / bị khóa → mọi phiên cũ hết hiệu lực
  sessionVersion  Int       @default(0)
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  ratings         Rating[]
  comments        Comment[]
  reports         ChapterReport[]
}

enum OtpPurpose { VERIFY RESET }

/// Mã OTP 6 số gửi qua email
model EmailOtp {
  id        Int        @id @default(autoincrement())
  email     String
  purpose   OtpPurpose
  codeHash  String     // sha256(mã + SESSION_SECRET), không lưu mã gốc
  attempts  Int        @default(0)
  expiresAt DateTime
  usedAt    DateTime?
  createdAt DateTime   @default(now())
  @@index([email, purpose, createdAt])
}

/// Mỗi tài khoản chấm một lần cho mỗi truyện, chấm lại thì đổi số sao
model Rating {
  id        Int      @id @default(autoincrement())
  storyId   Int
  story     Story    @relation(fields: [storyId], references: [id], onDelete: Cascade)
  userId    Int
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  stars     Int      // 1..5
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  @@unique([storyId, userId])
}

/// Bình luận: chapterId = null là bình luận chung của truyện. Trả lời được 1 cấp.
model Comment {
  id        Int       @id @default(autoincrement())
  storyId   Int
  story     Story     @relation(fields: [storyId], references: [id], onDelete: Cascade)
  chapterId Int?
  chapter   Chapter?  @relation(fields: [chapterId], references: [id], onDelete: Cascade)
  userId    Int
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  parentId  Int?
  parent    Comment?  @relation("Replies", fields: [parentId], references: [id], onDelete: Cascade)
  replies   Comment[] @relation("Replies")
  content   String    // 1–1000 ký tự
  hiddenAt  DateTime? // admin ẩn
  deletedAt DateTime? // người viết tự xóa
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
  @@index([storyId, chapterId, parentId, createdAt])
  @@index([createdAt])
}

/// Lượt đọc theo ngày của từng truyện (DailyStat hiện chỉ đếm cho cả web)
model StoryDailyStat {
  storyId Int
  story   Story  @relation(fields: [storyId], references: [id], onDelete: Cascade)
  date    String // "YYYY-MM-DD" giờ Việt Nam, giống DailyStat
  views   Int    @default(0)
  @@id([storyId, date])
  @@index([date])
}

enum ReportReason { MISSING_TEXT WRONG_CONTENT TYPO OTHER }
enum ReportStatus { OPEN RESOLVED }

/// Độc giả báo chương lỗi
model ChapterReport {
  id         Int          @id @default(autoincrement())
  chapterId  Int
  chapter    Chapter      @relation(fields: [chapterId], references: [id], onDelete: Cascade)
  userId     Int?         // có khi người báo đã đăng nhập
  user       User?        @relation(fields: [userId], references: [id], onDelete: SetNull)
  reason     ReportReason
  note       String       @default("")   // tối đa 500 ký tự
  ipHash     String
  status     ReportStatus @default(OPEN)
  createdAt  DateTime     @default(now())
  resolvedAt DateTime?
  @@index([status, createdAt])
  @@index([chapterId, ipHash, createdAt])
}
```

- [x] Viết schema, chạy `prisma migrate dev`, cập nhật dữ liệu mẫu (2 độc giả đã xác minh, vài lượt chấm, bình luận, báo lỗi, StoryDailyStat)
- [x] `src/lib/client-ip.ts`: chuyển hàm lấy IP đang nằm trong `admin/actions.ts` sang đây, thêm `ipHash()`
- [x] `src/lib/rate-limit.ts` dùng chung: đếm số dòng `LoginAttempt` theo `scope + ip` trong một khoảng thời gian
- [x] Trước khi viết form và server action, đọc tài liệu Next 16 trong `node_modules/next/dist/docs/` (server actions, `useActionState`, `cookies()`, cache)

#### 7.1 Tùy chỉnh khi đọc

- [x] Thêm vào `DEFAULT_READER` trong `ChapterReader.tsx` (vẫn dùng khóa `mlc:reader`, ai đã lưu cài đặt cũ thì các ô mới lấy giá trị mặc định):
  - `font`: `"serif"` (có chân, mặc định) | `"sans"` (không chân). Cả hai font phải hiện đủ dấu tiếng Việt
  - `leading`: Sát 1.6 / Vừa 1.9 (mặc định, giữ như cũ) / Thoáng 2.2
  - `width`: `"narrow"` (~36rem) / `"medium"` (~48rem, như hiện nay) / `"wide"` (~60rem). Trên điện thoại luôn dùng full chiều ngang
- [x] Gom thanh cỡ chữ và nền hiện tại vào bảng "Aa" bật/tắt được, có nút "Về mặc định"
- [x] Đọc `JSON.parse` kèm kiểm tra giá trị: giá trị lạ thì dùng mặc định

#### 7.2 Mục lục trong lúc đọc

- [x] `GET /api/truyen/[slug]/muc-luc` trả `[{ n, t }]`, cache bằng header `Cache-Control` (CDN 5 phút). **Không** nhét cả mục lục vào trang chương vì truyện có hàng nghìn chương sẽ làm trang nặng
- [x] `components/reader/TocDrawer.tsx`: ngăn kéo trượt từ bên phải (điện thoại thì chiếm full màn hình). Chỉ tải mục lục khi mở lần đầu. Tô sáng và tự cuộn tới chương đang đọc. Có ô "Nhảy tới chương số…" và lọc theo tên. Đóng bằng Esc, bấm ra ngoài hoặc nút ✕. Có `role="dialog"` và giữ focus
- [x] Nút "Mục lục" ở thanh trên và cạnh nút chương trước/sau. Chọn chương thì dừng audio rồi `router.push`

#### 7.3 Tài khoản độc giả + OTP email

**Gửi email**: `src/lib/mail.ts` dùng `nodemailer` qua **Gmail SMTP** (bật xác minh 2 bước → tạo "Mật khẩu ứng dụng", khoảng 500 email/ngày, miễn phí). Biến môi trường mới: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`. Chạy trên máy mà chưa khai báo SMTP thì in mã OTP ra console. Khi có tên miền riêng thì đổi sang Resend, chỉ phải sửa file này.

**Phiên đăng nhập dùng JWT** (thư viện `jose` có sẵn, cùng cách làm với admin trong `src/lib/session.ts`):

- JWT ký HS256 bằng `SESSION_SECRET`, nội dung `{ sub: userId, v: sessionVersion, role: "reader" }`, hết hạn sau 30 ngày
- Lưu trong cookie riêng `mlc_reader` (httpOnly, sameSite=lax, secure khi chạy production). Không đụng tới cookie `mlc_admin`. JS phía trình duyệt không đọc được nên không lưu trong localStorage
- Thêm `signReaderSession()` / `verifyReaderToken()` vào `src/lib/session.ts` (chạy được cả trong `proxy.ts`). Bắt buộc kiểm tra `role === "reader"` để token admin và token độc giả không dùng lẫn cho nhau
- **Đăng ký**: tạo tài khoản rồi gửi OTP, **chưa** cấp JWT. Nhập đúng OTP thì mới cấp JWT, tức là đăng nhập luôn
- **Đăng nhập**: mật khẩu đúng và tài khoản đã xác minh thì cấp JWT mới và ghi cookie
- **Đăng xuất**: xóa cookie `mlc_reader`. Nút "Đăng xuất khỏi mọi thiết bị" ở `/tai-khoan` tăng `sessionVersion`, nên mọi JWT cũ (cả token bị lộ) mất hiệu lực dù chưa hết hạn
- **Đổi mật khẩu / quên mật khẩu / admin khóa**: tăng `sessionVersion`, rồi cấp JWT mới cho máy đang dùng (trừ trường hợp bị khóa)
- `getCurrentUser()` trong `src/lib/reader-auth.ts` (bọc `cache()` của React): kiểm tra chữ ký JWT, rồi tra DB xem `v` có khớp `sessionVersion` không và có bị khóa không. Sai thì coi như chưa đăng nhập. Mọi thao tác ghi (chấm sao, bình luận, đổi thông tin) đều gọi hàm này
- JWT còn dưới 7 ngày là hết hạn mà người dùng vẫn đang vào web thì tự cấp JWT mới, để không bị đăng xuất giữa chừng

**Quy tắc OTP**: 6 chữ số (`crypto.randomInt`), hết hạn sau 10 phút. Nhập sai 5 lần thì mã đó bị hủy. Gửi lại phải chờ 60 giây. Mỗi email tối đa 5 mã mỗi giờ, mỗi IP tối đa 20 mã mỗi giờ. Mã mới làm mã cũ cùng mục đích hết hiệu lực.

- [x] `/dang-ky`: email, tên hiển thị, mật khẩu (≥ 8 ký tự), nhập lại mật khẩu → tạo User chưa xác minh → gửi OTP → chuyển sang `/xac-minh`
  - Email đã có tài khoản **đã xác minh** thì báo "Email đã được dùng". Email có tài khoản **chưa xác minh** thì cập nhật tên + mật khẩu và gửi lại OTP (tránh kẹt khi người dùng gõ nhầm rồi bỏ dở)
- [x] `/xac-minh`: 6 ô nhập mã (dán được cả dãy), nút "Gửi lại mã" có đếm ngược. Đúng mã thì đặt `emailVerifiedAt`, đăng nhập luôn, quay về trang trước đó
- [x] `/dang-nhap`: email + mật khẩu. Giới hạn sai 5 lần / 15 phút theo IP (`scope = "reader"`). Tài khoản chưa xác minh thì gửi OTP và chuyển sang `/xac-minh`. Tài khoản bị khóa thì báo "Tài khoản đã bị khóa"
- [x] `/quen-mat-khau`: nhập email → **luôn** báo "Nếu email có tài khoản, mã đã được gửi" (không để lộ email nào đã đăng ký) → nhập OTP + mật khẩu mới → tăng `sessionVersion` (đăng xuất mọi máy khác) và đăng nhập máy này
- [x] `/tai-khoan`: đổi tên hiển thị, đổi mật khẩu (phải nhập mật khẩu cũ, xong thì tăng `sessionVersion`), đăng xuất. Liệt kê các truyện mình đã chấm sao và bình luận gần đây
- [x] Tham số `?tiep=/truyen/...` để quay lại trang cũ sau khi đăng nhập. **Chỉ nhận đường dẫn bắt đầu bằng `/` và không phải `//`**, để kẻ xấu không lợi dụng chuyển người dùng sang web lạ
- [x] Thanh trên trang độc giả: chưa đăng nhập thì có nút "Đăng nhập". Đã đăng nhập thì hiện tên kèm menu (Tài khoản / Đăng xuất)
- [x] Mẫu email tiếng Việt kiểu cổ trang (HTML đơn giản kèm bản chữ thường): "Mã xác minh Mộng Linh Các: 123456 (hết hạn sau 10 phút)"
- [x] Admin `/admin/doc-gia`: danh sách độc giả (tìm theo tên/email), ngày tạo, đã xác minh chưa, số bình luận. Có nút Khóa / Mở khóa (khóa thì tăng `sessionVersion`)
- [x] `robots.txt` chặn các trang `/dang-nhap`, `/dang-ky`, `/xac-minh`, `/quen-mat-khau`, `/tai-khoan`
- [x] Cập nhật `.env.example` và README (cách lấy mật khẩu ứng dụng Gmail)

#### 7.4 Đánh giá sao (chỉ tài khoản đã xác minh)

- [x] Server action `rateStory(storyId, stars)`: `getCurrentUser()` bắt buộc đã xác minh, upsert `Rating`, cập nhật `ratingSum`/`ratingCount` **trong cùng transaction** (chấm lại thì cộng phần chênh lệch). Dùng SQL thô để không đổi `updatedAt` của truyện, giống `/api/view`
- [x] Trang truyện: 5 ngôi sao, có hover và dùng được bàn phím, kèm dòng "4,6 / 5 (128 lượt)" và số sao mình đã chấm. Chưa đăng nhập mà bấm sao thì hiện "Đăng nhập để đánh giá" kèm link `/dang-nhap?tiep=…`
- [x] `StoryCard`: hiện "★ 4,6" khi có từ 3 lượt chấm trở lên. Sửa mọi chỗ select dùng cho StoryCard để lấy thêm `ratingSum`, `ratingCount`
- [x] JSON-LD `aggregateRating` trên trang truyện (SEO)

#### 7.5 Bình luận (theo truyện + theo chương, hiện ngay)

- [x] `components/comments/CommentSection.tsx` dùng ở cuối trang truyện (`chapterId = null`) và cuối mỗi chương (`chapterId = id chương`)
  - Mới nhất lên đầu, mỗi lần 20 bình luận, nút "Xem thêm" (phân trang bằng cursor `id`)
  - Mỗi bình luận có tên, thời gian ("5 phút trước"), nội dung, nút Trả lời (1 cấp), nút Xóa nếu là của mình
  - Nội dung hiện như chữ thường (React tự escape), giữ xuống dòng, **không biến link thành link bấm được** để chống spam
  - Chưa đăng nhập thì thay ô nhập bằng "Đăng nhập để bình luận". Đăng xong thì chèn ngay bình luận vào danh sách rồi `router.refresh()`
  - Bình luận đã xóa mà còn câu trả lời thì hiện "Bình luận đã bị xóa"; đã bị admin ẩn thì không hiện
- [x] Server action `postComment`, `deleteComment` kiểm tra:
  - Đã đăng nhập, đã xác minh, không bị khóa. `parentId` phải thuộc cùng truyện/chương và chính nó không phải câu trả lời
  - Nội dung 1–1000 ký tự sau khi trim, chặn bình luận toàn khoảng trắng hoặc gõ lặp một ký tự
  - Lọc từ cấm theo `Setting.bannedWords`, không phân biệt hoa thường và có dấu/không dấu. Dính từ cấm thì từ chối và báo cho người viết
  - Mỗi tài khoản cách nhau ít nhất 20 giây, tối đa 50 bình luận mỗi ngày
- [x] Trang truyện hiện số bình luận ("💬 32") cạnh điểm sao
- [x] Admin `/admin/binh-luan`: bình luận mới nhất (lọc theo truyện, theo độc giả), các nút Ẩn / Hiện lại / Khóa người viết. Thêm ô "Từ cấm" trong trang Cài đặt
- [x] Trang Tổng quan admin: số bình luận hôm nay, kèm 5 bình luận mới nhất

#### 7.6 Báo lỗi chương

- [x] Nút "Báo lỗi chương" nhỏ ở cuối chương → hộp thoại gồm lý do (Thiếu chữ / Sai nội dung, lẫn chương / Lỗi chính tả / Khác) và ghi chú không bắt buộc. Ai cũng báo được, đã đăng nhập thì gắn `userId`
- [x] `POST /api/report`: kiểm tra bằng zod. Mỗi IP chỉ báo 1 lần cho mỗi chương trong 24 giờ (báo trùng vẫn trả "đã nhận", không tạo dòng mới) và tối đa 10 báo lỗi mỗi giờ. Lưu localStorage `mlc:reported:{chapterId}` để đổi nút thành "Đã báo lỗi, cảm ơn bạn"
- [x] Admin `/admin/bao-loi`: tab Chưa xử lý / Đã xử lý; mỗi dòng có truyện, chương, lý do, ghi chú, người báo, số người báo cùng chương. Có nút "Sửa chương" và "Đã xử lý"
- [x] Số báo lỗi chưa xử lý hiện trên menu admin, đếm trong `admin/(panel)/layout.tsx` giống `dueCount`. Thêm khối "Báo lỗi mới" trên Tổng quan
- [x] Lưu chương xong thì tự đánh dấu đã xử lý các báo lỗi đang mở của chương đó

#### 7.7 Truyện tương tự

- [x] `src/lib/related.ts` với hàm `getRelatedStories(story, 6)`: lấy truyện chung ít nhất 1 thể loại (`genres: { hasSome }`), bỏ truyện đang xem, sắp theo số thể loại trùng rồi đến lượt xem. Thiếu thì lấy thêm truyện xem nhiều cho đủ
- [x] Khối "Truyện tương tự" cuối trang truyện, dùng lại `StoryCard`. Ở cuối chương **mới nhất** thì gợi ý 1–2 truyện

#### 7.8 Bảng xếp hạng

- [x] `/api/view`: cộng thêm `StoryDailyStat` (upsert `storyId + date`) trong transaction đang có
- [x] `src/lib/ranking.ts` với hàm `getRanking(range, limit)`: `groupBy storyId` lấy `sum(views)` với `date >= mốc`, gồm Ngày (hôm nay), Tuần (7 ngày), Tháng (30 ngày). Cache khoảng 5–10 phút
- [x] Trang `/bang-xep-hang?k=ngay|tuan|thang`: top 20, ba hạng đầu trình bày kiểu bảng vàng cổ trang. Hiện lượt đọc trong kỳ, điểm sao, số chương. Mỗi tab chưa có dữ liệu thì hiện "Chưa có dữ liệu, quay lại sau nhé"
- [x] Khối top 5 (đổi tab Ngày/Tuần/Tháng) trên trang chủ, thêm link vào thanh menu và `sitemap.xml`

> ⚠️ Lượt đọc theo từng truyện chỉ bắt đầu được đếm từ lúc deploy 7.8, dữ liệu cũ trong `DailyStat` không chia được theo truyện. Những ngày đầu bảng Tuần/Tháng sẽ ít dữ liệu.

#### Kiểm tra cuối giai đoạn

- [x] `npm run lint`, `npm run build` không lỗi
- [x] Đăng ký → xác minh → bình luận, chấm sao. Thử nhập OTP sai 5 lần, thử mã hết hạn, thử gửi lại mã (đã thử với mã in ra console khi chạy dev)
- [ ] Nhận OTP qua **Gmail thật**: cần điền `SMTP_USER` / `SMTP_PASS` vào `.env` rồi đăng ký bằng một email thật
- [x] Quên mật khẩu → đổi xong thì máy khác đang đăng nhập bị đăng xuất
- [x] Admin khóa tài khoản → người đó không bình luận, chấm sao được nữa và bị đăng xuất
- [x] Chấm sao 2 lần → số lượt không tăng, chỉ đổi điểm. Báo lỗi trùng → admin chỉ thấy 1 dòng
- [x] `/dang-nhap?tiep=//web-la.com` → về trang chủ, không bị chuyển ra ngoài
- [x] Thử trên điện thoại: ngăn kéo mục lục, bảng "Aa", ô nhập OTP, bình luận

---

## Để sau (không làm trong bản đầu)

- Theo dõi truyện (báo chương mới qua email), đồng bộ tủ truyện theo tài khoản, đăng nhập bằng Google
- Upload ảnh bìa (Cloudinary)
- Nhập chương hàng loạt từ file .txt / .docx
- Giọng đọc chất lượng cao qua dịch vụ TTS trả phí, lưu sẵn file mp3
- Mở khóa phía server (chặt hơn)
- Tự đăng bài lên Facebook/TikTok qua API (cần xin duyệt ứng dụng)
- Nhắc lịch qua email/Zalo khi không mở trang admin
