const STYLES: Record<string, string> = {
  placed: "bg-blue-100 text-blue-700",
  accepted: "bg-indigo-100 text-indigo-700",
  ready: "bg-purple-100 text-purple-700",
  out_for_delivery: "bg-orange-100 text-orange-700",
  delivered: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-stone-200 text-stone-600",
  rejected: "bg-red-100 text-red-700",
  refunded: "bg-red-100 text-red-700",
  // seller/product/payout statuses
  pending: "bg-yellow-100 text-yellow-700",
  approved: "bg-emerald-100 text-emerald-700",
  live: "bg-emerald-100 text-emerald-700",
  suspended: "bg-red-100 text-red-700",
  hidden: "bg-stone-200 text-stone-600",
  due: "bg-yellow-100 text-yellow-700",
  paid: "bg-emerald-100 text-emerald-700",
  withheld: "bg-red-100 text-red-700",
  reversed: "bg-red-100 text-red-700",
  open: "bg-yellow-100 text-yellow-700",
  resolved: "bg-emerald-100 text-emerald-700",
  visible: "bg-emerald-100 text-emerald-700",
};

const LABELS: Record<string, string> = {
  out_for_delivery: "Out for delivery",
  wrong_item: "Wrong item",
};

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STYLES[status] ?? "bg-stone-100 text-stone-600"}`}
    >
      {LABELS[status] ?? status.replace(/_/g, " ")}
    </span>
  );
}
