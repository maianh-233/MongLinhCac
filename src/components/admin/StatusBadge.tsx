import { STATUS_LABEL } from "@/lib/text";

export function StatusBadge({ status }: { status: "ONGOING" | "COMPLETED" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        status === "COMPLETED" ? "bg-jade/10 text-jade" : "bg-son/10 text-son"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${status === "COMPLETED" ? "bg-jade" : "bg-son"}`} />
      {STATUS_LABEL[status]}
    </span>
  );
}
