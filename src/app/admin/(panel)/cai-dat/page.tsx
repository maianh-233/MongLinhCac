import { Megaphone, MessageSquareOff, Settings, ShieldCheck, Sparkles } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { getFestival } from "@/lib/festivals";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { NoticeForm } from "@/components/admin/NoticeForm";
import { FestivalForm } from "@/components/admin/FestivalForm";
import { BannedWordsForm } from "@/components/admin/BannedWordsForm";
import { PageHeader } from "@/components/admin/PageHeader";

export default async function SettingsPage() {
  const settings = await getSettings();
  const festival = getFestival(settings.festival);
  const bannedCount = settings.bannedWords.split("\n").filter((w) => w.trim()).length;
  return (
    <div className="max-w-4xl space-y-10">
      <PageHeader icon={Settings} title="Cài đặt" description="Cổng link Shopee, thông báo chạy chữ, giao diện ngày lễ và từ cấm trong bình luận." />

      <section className="max-w-2xl">
        <SectionTitle icon={ShieldCheck} title="Cổng link Shopee" />
        <SettingsForm settings={settings} />
      </section>

      <section className="max-w-2xl" id="thong-bao">
        <SectionTitle icon={Megaphone} title="Thông báo chạy chữ" status={settings.noticeEnabled ? "Đang hiện" : "Đang tắt"} on={settings.noticeEnabled} />
        <NoticeForm settings={settings} />
      </section>

      <section id="ngay-le">
        <SectionTitle icon={Sparkles} title="Giao diện ngày lễ" status={festival ? `Đang bật: ${festival.name}` : "Đang tắt"} on={!!festival} />
        <p className="-mt-1 mb-3 text-sm text-ink-soft">
          Web không tự bật theo lịch. Bạn chọn ngày lễ và bấm lưu thì giao diện mới hiện, hết lễ thì chọn &ldquo;Không trang trí&rdquo;.
        </p>
        <FestivalForm settings={settings} />
      </section>

      <section className="max-w-2xl" id="tu-cam">
        <SectionTitle
          icon={MessageSquareOff}
          title="Từ cấm trong bình luận"
          status={bannedCount ? `${bannedCount} từ` : "Chưa có"}
          on={bannedCount > 0}
        />
        <BannedWordsForm bannedWords={settings.bannedWords} />
      </section>
    </div>
  );
}

function SectionTitle({ icon: Icon, title, status, on }: { icon: typeof Settings; title: string; status?: string; on?: boolean }) {
  return (
    <h2 className="mb-3 flex flex-wrap items-center gap-2 font-serif text-lg font-bold text-son-dark">
      <Icon size={18} /> {title}
      {status && (
        <span
          className={`rounded-full px-2 py-0.5 font-sans text-xs font-semibold ${on ? "bg-jade/15 text-jade" : "bg-ink-soft/10 text-ink-soft"}`}
        >
          {status}
        </span>
      )}
    </h2>
  );
}
