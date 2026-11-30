import { ExternalLink, MousePointerClick, ShoppingBag, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ConfirmButton } from "@/components/admin/FormBits";
import { LinkForm } from "@/components/admin/LinkForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { deleteLink, toggleLink } from "@/app/admin/actions";

export default async function LinksPage() {
  const links = await prisma.affiliateLink.findMany({ orderBy: { createdAt: "desc" } });
  const active = links.filter((l) => l.active).length;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ShoppingBag}
        title="Link Shopee Affiliate"
        description={`${active}/${links.length} link đang bật. Mỗi lần mở chương, web chọn ngẫu nhiên một link đang bật.`}
      />

      <LinkForm />

      {links.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-10 text-center text-ink-soft">
          <ShoppingBag size={32} className="text-gold-dark" />
          <p>Chưa có link nào. Lấy link trong ứng dụng Shopee › Tiếp thị liên kết › Lấy link.</p>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-admin table-stack lg:min-w-[600px]">
            <thead>
              <tr>
                <th>Link</th>
                <th className="!text-right">Lượt bấm</th>
                <th>Trạng thái</th>
                <th className="w-24" />
              </tr>
            </thead>
            <tbody>
              {links.map((l) => (
                <tr key={l.id}>
                  <td className="max-w-sm">
                    <p className="font-semibold">{l.label || "Không có ghi chú"}</p>
                    <p className="truncate text-xs text-ink-soft">{l.url}</p>
                  </td>
                  <td data-label="Lượt bấm" className="text-right">
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <MousePointerClick size={14} className="text-ink-soft" />
                      {l.clicks.toLocaleString("vi-VN")}
                    </span>
                  </td>
                  <td data-label="Trạng thái">
                    <form action={toggleLink}>
                      <input type="hidden" name="id" value={l.id} />
                      <button className="flex items-center gap-2 text-xs font-semibold" title="Bấm để bật/tắt">
                        <span
                          aria-hidden
                          className={`relative h-5 w-9 rounded-full transition-colors ${l.active ? "bg-son" : "bg-ink-soft/30"}`}
                        >
                          <span
                            className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                              l.active ? "left-0.5 translate-x-4" : "left-0.5"
                            }`}
                          />
                        </span>
                        <span className={l.active ? "text-son" : "text-ink-soft"}>{l.active ? "Đang bật" : "Đang tắt"}</span>
                      </button>
                    </form>
                  </td>
                  <td className="stack-actions">
                    <div className="flex justify-end gap-1">
                      <a href={l.url} target="_blank" rel="noopener noreferrer" className="icon-btn" title="Mở link" aria-label="Mở link">
                        <ExternalLink size={16} />
                      </a>
                      <form action={deleteLink}>
                        <input type="hidden" name="id" value={l.id} />
                        <ConfirmButton message="Xóa link này?" className="icon-btn icon-btn-danger" label="Xóa link">
                          <Trash2 size={16} />
                        </ConfirmButton>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
