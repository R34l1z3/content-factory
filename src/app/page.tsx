import Link from "next/link";
import { FormatSelector } from "@/components/FormatSelector";
import { StatusPill } from "@/components/StatusPill";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [profiles, formats, drafts, scheduledPosts] = await Promise.all([
    prisma.businessProfile.findMany({ orderBy: { updatedAt: "desc" } }),
    prisma.contentFormat.findMany({ orderBy: { name: "asc" } }),
    prisma.contentDraft.findMany({ orderBy: { updatedAt: "desc" }, take: 5 }),
    prisma.scheduledPost.count()
  ]);

  const needsReviewCount = drafts.filter((draft) => draft.status === "NeedsReview").length;
  const approvedCount = drafts.filter((draft) => draft.status === "Approved").length;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <section className="grid gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-semibold text-ink">Dashboard</h1>
            <div className="mt-1 text-sm text-slate-600">Demo workspace</div>
          </div>
          <Link
            href="/drafts"
            className="rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink hover:bg-paper focus:outline-none focus:ring-2 focus:ring-accent"
          >
            Review drafts
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="border-l-4 border-amber-400 bg-white px-4 py-3">
            <div className="text-2xl font-semibold text-ink">{needsReviewCount}</div>
            <div className="text-sm text-slate-600">Needs review</div>
          </div>
          <div className="border-l-4 border-emerald-500 bg-white px-4 py-3">
            <div className="text-2xl font-semibold text-ink">{approvedCount}</div>
            <div className="text-sm text-slate-600">Approved</div>
          </div>
          <div className="border-l-4 border-blue-500 bg-white px-4 py-3">
            <div className="text-2xl font-semibold text-ink">{scheduledPosts}</div>
            <div className="text-sm text-slate-600">Scheduled posts</div>
          </div>
        </div>

        <section className="grid gap-3">
          <h2 className="text-lg font-semibold text-ink">Recent Drafts</h2>
          {drafts.length === 0 ? (
            <div className="rounded-md border border-line bg-white p-4 text-sm text-slate-600">No drafts yet.</div>
          ) : (
            <div className="grid gap-2">
              {drafts.map((draft) => (
                <Link
                  href="/drafts"
                  key={draft.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-line bg-white p-3 hover:bg-paper focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  <span className="min-w-0 truncate text-sm font-medium text-ink">{draft.idea}</span>
                  <StatusPill status={draft.status} />
                </Link>
              ))}
            </div>
          )}
        </section>
      </section>

      <FormatSelector profiles={profiles} formats={formats} />
    </div>
  );
}
