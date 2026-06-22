import { DraftCard } from "@/components/DraftCard";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function DraftsPage() {
  const drafts = await prisma.contentDraft.findMany({ orderBy: { updatedAt: "desc" } });

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Review Queue</h1>
        <div className="mt-1 text-sm text-slate-600">{drafts.length} drafts</div>
      </div>
      {drafts.length === 0 ? (
        <div className="rounded-md border border-line bg-white p-5 text-sm text-slate-600">No drafts yet.</div>
      ) : (
        drafts.map((draft) => <DraftCard key={draft.id} draft={draft} />)
      )}
    </div>
  );
}
