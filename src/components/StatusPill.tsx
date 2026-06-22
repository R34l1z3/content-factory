import type { DraftStatus } from "@/lib/domain/types";

const styles: Record<DraftStatus, string> = {
  Idea: "bg-slate-100 text-slate-800 ring-slate-200",
  Generating: "bg-cyan-100 text-cyan-900 ring-cyan-200",
  NeedsReview: "bg-amber-100 text-amber-900 ring-amber-200",
  Approved: "bg-emerald-100 text-emerald-900 ring-emerald-200",
  Scheduled: "bg-blue-100 text-blue-900 ring-blue-200",
  Publishing: "bg-indigo-100 text-indigo-900 ring-indigo-200",
  Published: "bg-green-100 text-green-900 ring-green-200",
  Rejected: "bg-red-100 text-red-900 ring-red-200",
  Failed: "bg-rose-100 text-rose-900 ring-rose-200",
  NeedsAttention: "bg-orange-100 text-orange-900 ring-orange-200"
};

export function StatusPill({ status }: { status: string }) {
  const style = styles[status as DraftStatus] ?? "bg-slate-100 text-slate-800 ring-slate-200";

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${style}`}>
      {status}
    </span>
  );
}
