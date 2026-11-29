import type { LucideIcon } from "lucide-react";

export function PageHeader({
  icon: Icon,
  title,
  description,
  actions,
}: {
  icon: LucideIcon;
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-gold/60 bg-gradient-to-br from-son-light to-son-dark text-gold-light shadow-[0_6px_16px_-8px_rgba(107,15,19,0.8)]">
          <Icon size={22} strokeWidth={1.8} />
        </span>
        <div>
          <h1 className="font-serif text-2xl font-bold leading-tight text-son-dark">{title}</h1>
          {description && <p className="mt-0.5 text-sm text-ink-soft">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
