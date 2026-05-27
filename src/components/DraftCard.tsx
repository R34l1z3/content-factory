import type { ContentDraft } from "@prisma/client";
import { Check, Send, X } from "lucide-react";
import { approveDraftAction, publishDraftAction, rejectDraftAction, scheduleDraftAction } from "@/app/actions/drafts";
import type { PlatformCaption } from "@/lib/domain/types";
import { StatusPill } from "@/components/StatusPill";

function parseCaptions(value: string): PlatformCaption[] {
  try {
    const parsed = JSON.parse(value) as PlatformCaption[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function nextHourDatetimeLocal() {
  const date = new Date(Date.now() + 60 * 60 * 1000);
  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function DraftCard({ draft }: { draft: ContentDraft }) {
  const captions = parseCaptions(draft.captionsJson);

  return (
    <article className="grid gap-4 rounded-md border border-line bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold text-ink">{draft.idea}</h2>
          <div className="mt-1 text-sm text-slate-600">{draft.visualPrompt}</div>
        </div>
        <StatusPill status={draft.status} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <div className="flex aspect-[9/16] min-h-80 flex-col items-center justify-center rounded-md border border-line bg-paper px-4 text-center text-sm text-slate-600">
          <span className="font-semibold text-ink">9:16 preview placeholder</span>
          <span className="mt-2 break-all text-xs">{draft.videoUrl || "No video URL"}</span>
        </div>

        <div className="grid gap-4">
          <section>
            <h3 className="text-sm font-semibold text-ink">Script</h3>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{draft.script}</p>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-ink">Voiceover</h3>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{draft.voiceoverText}</p>
          </section>

          <section className="grid gap-2">
            <h3 className="text-sm font-semibold text-ink">Captions</h3>
            {captions.length > 0 ? (
              captions.map((caption) => (
                <div key={caption.platform} className="rounded-md border border-line bg-paper p-3 text-sm">
                  <div className="font-semibold text-ink">{caption.platform}</div>
                  <div className="mt-1">{caption.title}</div>
                  <div className="mt-1 text-slate-600">{caption.description}</div>
                  <div className="mt-1 text-slate-500">{caption.hashtags.join(" ")}</div>
                  <div className="mt-1 text-slate-700">{caption.callToAction}</div>
                </div>
              ))
            ) : (
              <div className="rounded-md border border-line bg-paper p-3 text-sm text-slate-600">No captions available.</div>
            )}
          </section>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        {draft.status === "NeedsReview" ? (
          <>
            <form action={approveDraftAction}>
              <input type="hidden" name="draftId" value={draft.id} />
              <input type="hidden" name="note" value="Approved in UI" />
              <button className="inline-flex items-center gap-2 rounded-md bg-accent px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2">
                <Check size={16} aria-hidden="true" />
                Approve
              </button>
            </form>
            <form action={rejectDraftAction}>
              <input type="hidden" name="draftId" value={draft.id} />
              <input type="hidden" name="note" value="Rejected in UI" />
              <button className="inline-flex items-center gap-2 rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink hover:bg-paper focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2">
                <X size={16} aria-hidden="true" />
                Reject
              </button>
            </form>
          </>
        ) : null}

        {draft.status === "Approved" ? (
          <form action={scheduleDraftAction} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="draftId" value={draft.id} />
            <input type="hidden" name="platforms" value="Instagram" />
            <input type="hidden" name="platforms" value="TikTok" />
            <input type="hidden" name="platforms" value="YouTube" />
            <input
              name="scheduledAt"
              type="datetime-local"
              defaultValue={nextHourDatetimeLocal()}
              className="rounded-md border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent"
              required
            />
            <button className="rounded-md bg-ink px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-ink focus:ring-offset-2">
              Schedule
            </button>
          </form>
        ) : null}

        {draft.status === "Scheduled" ? (
          <form action={publishDraftAction}>
            <input type="hidden" name="draftId" value={draft.id} />
            <button className="inline-flex items-center gap-2 rounded-md bg-ink px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-ink focus:ring-offset-2">
              <Send size={16} aria-hidden="true" />
              Publish now
            </button>
          </form>
        ) : null}
      </div>
    </article>
  );
}
