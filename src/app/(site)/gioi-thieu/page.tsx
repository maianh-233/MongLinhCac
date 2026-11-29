import type { Metadata } from "next";
import Link from "next/link";
import { Seal } from "@/components/Seal";

export const metadata: Metadata = {
  title: "Giới thiệu",
  description: "Vì sao Mộng Linh Các miễn phí và vì sao mỗi chương có một link Shopee.",
};

const FAQ = [
  {
    q: "Bấm link Shopee có mất tiền không?",
    a: "Không. Bấm link chỉ mở trang Shopee, bạn không cần mua gì cả. Bấm xong, quay lại đây là đọc hoặc nghe được ngay.",
  },
  {
    q: "Nếu tôi có mua hàng thì sao?",
    a: "Bạn trả đúng giá Shopee niêm yết, không cộng thêm đồng nào. Shopee sẽ trích một phần hoa hồng nhỏ cho Mộng Linh Các. Đó là cách web có tiền trả phí máy chủ và tiếp tục ra chương mới.",
  },
  {
    q: "Vì sao mỗi chương đều phải bấm?",
    a: "Mỗi lượt bấm là một lượt ủng hộ nho nhỏ. Mộng Linh Các không chạy quảng cáo bật lên, không bắt đăng ký, không thu phí đọc. Bấm một lần mở khóa chương đó, mở chương khác thì hộp thoại hiện lại.",
  },
  {
    q: "Shopee mở ra rồi, làm sao quay lại?",
    a: "Trên máy tính, link mở ở tab mới: bấm lại tab Mộng Linh Các. Trên điện thoại, nếu ứng dụng Shopee bật lên, bấm nút quay lại hoặc chuyển về trình duyệt là được.",
  },
  {
    q: "Tính năng nghe truyện hoạt động thế nào?",
    a: "Mộng Linh Các dùng giọng đọc có sẵn trong trình duyệt của bạn. Điện thoại Android và iPhone đều có sẵn giọng tiếng Việt. Một số máy tính Windows cần cài thêm gói giọng tiếng Việt trong phần Cài đặt › Thời gian & ngôn ngữ › Giọng nói.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <section className="frame px-6 py-10 text-center sm:px-12">
        <div className="flex justify-center">
          <Seal size={64} />
        </div>
        <h1 className="mt-5 font-serif text-3xl font-bold text-son-dark">Về Mộng Linh Các</h1>
        <p className="mx-auto mt-4 max-w-xl font-serif text-lg leading-relaxed text-ink-soft">
          Một góc nhỏ để đọc truyện và nghe truyện, <strong className="text-son">miễn phí cho tất cả mọi người</strong>.
          Web được nuôi sống nhờ <strong className="text-son">link tiếp thị liên kết Shopee</strong>.
        </p>
      </section>

      <section>
        <h2 className="heading-orn mb-6 text-xl">Cách web duy trì</h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {[
            ["壹", "Mở chương", "Bạn chọn truyện và mở một chương bất kỳ."],
            ["貳", "Bấm link Shopee", "Hộp thoại hiện ra. Bấm nút, Shopee mở ở tab mới."],
            ["參", "Đọc hoặc nghe", "Quay lại là chương đã mở khóa, đọc chữ hoặc bấm ▶ để nghe."],
          ].map(([num, title, body]) => (
            <li key={num} className="frame p-5 text-center">
              <span className="font-serif text-3xl text-son">{num}</span>
              <h3 className="mt-2 font-serif font-bold">{title}</h3>
              <p className="mt-1 text-sm text-ink-soft">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="heading-orn mb-6 text-xl">Câu hỏi thường gặp</h2>
        <div className="space-y-3">
          {FAQ.map((item) => (
            <details key={item.q} className="group frame px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-serif font-bold text-son-dark">
                {item.q}
                <span className="text-gold-dark transition-transform group-open:rotate-45" aria-hidden>
                  ✚
                </span>
              </summary>
              <p className="mt-3 leading-relaxed text-ink-soft">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="border-y border-gold/50 py-8 text-center">
        <p className="font-serif text-lg italic text-ink-soft">
          “Mỗi lượt bấm của bạn là một chén trà mời người kể chuyện.”
        </p>
        <p className="mt-2 text-sm text-ink-soft/80">
          Mộng Linh Các tham gia chương trình Shopee Affiliate và nhận hoa hồng từ các đơn hàng qua link giới thiệu.
        </p>
        <Link href="/" className="btn-son mt-6">
          Vào kho truyện
        </Link>
      </section>
    </div>
  );
}
