import Link from "next/link";
import { Seal } from "@/components/Seal";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-20">
      <div className="frame max-w-md px-8 py-10 text-center">
        <div className="flex justify-center">
          <Seal size={60} char="迷" />
        </div>
        <h1 className="mt-5 font-serif text-2xl font-bold text-son-dark">Lạc lối rồi</h1>
        <p className="mt-2 text-ink-soft">Trang bạn tìm không có trong Mộng Linh Các.</p>
        <Link href="/" className="btn-son mt-6">
          Về kho truyện
        </Link>
      </div>
    </main>
  );
}
