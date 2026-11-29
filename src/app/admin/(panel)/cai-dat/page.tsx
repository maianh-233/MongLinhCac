import { Settings } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { PageHeader } from "@/components/admin/PageHeader";

export default async function SettingsPage() {
  const settings = await getSettings();
  return (
    <div className="max-w-2xl">
      <PageHeader icon={Settings} title="Cài đặt" description="Cách hoạt động của cổng link Shopee." />
      <SettingsForm settings={settings} />
    </div>
  );
}
