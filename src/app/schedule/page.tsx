import { StatusPill } from "@/components/StatusPill";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function SchedulePage() {
  const [posts, attempts] = await Promise.all([
    prisma.scheduledPost.findMany({
      include: { draft: true },
      orderBy: { scheduledAt: "asc" }
    }),
    prisma.publishAttempt.findMany({
      include: { draft: true },
      orderBy: { createdAt: "desc" }
    })
  ]);

  return (
    <div className="grid gap-6">
      <section className="grid gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Schedule</h1>
          <div className="mt-1 text-sm text-slate-600">{posts.length} scheduled posts</div>
        </div>

        {posts.length === 0 ? (
          <div className="rounded-md border border-line bg-white p-5 text-sm text-slate-600">No scheduled posts.</div>
        ) : (
          posts.map((post) => (
            <article key={post.id} className="rounded-md border border-line bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate font-semibold text-ink">{post.draft.idea}</div>
                  <div className="mt-1 text-sm text-slate-600">
                    {post.platforms} at {post.scheduledAt.toLocaleString()}
                  </div>
                </div>
                <StatusPill status={post.status} />
              </div>
            </article>
          ))
        )}
      </section>

      <section className="grid gap-3">
        <h2 className="text-xl font-semibold text-ink">Publish Attempts</h2>
        {attempts.length === 0 ? (
          <div className="rounded-md border border-line bg-white p-5 text-sm text-slate-600">No publish attempts.</div>
        ) : (
          attempts.map((attempt) => (
            <article key={attempt.id} className="rounded-md border border-line bg-white p-4 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-ink">{attempt.platform}</div>
                  <div className="mt-1 truncate text-slate-600">{attempt.draft.idea}</div>
                  {attempt.externalPostId ? <div className="mt-1 font-mono text-xs text-slate-500">{attempt.externalPostId}</div> : null}
                  {attempt.errorMessage ? <div className="mt-1 text-red-700">{attempt.errorMessage}</div> : null}
                </div>
                <StatusPill status={attempt.status} />
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
