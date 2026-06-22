import type { BusinessProfile, ContentFormat } from "@prisma/client";
import { Wand2 } from "lucide-react";
import { generateDraftAction } from "@/app/actions/drafts";

export function FormatSelector({ profiles, formats }: { profiles: BusinessProfile[]; formats: ContentFormat[] }) {
  const hasProfiles = profiles.length > 0;
  const hasFormats = formats.length > 0;
  const canGenerate = hasProfiles && hasFormats;
  const emptyMessage = !hasProfiles
    ? "Add a profile to generate drafts."
    : !hasFormats
      ? "Seed formats to generate drafts."
      : "";

  return (
    <form action={generateDraftAction} className="grid gap-4 rounded-md border border-line bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink">Generate Draft</h2>
        {!canGenerate ? <span className="text-xs font-medium text-caution">{emptyMessage}</span> : null}
      </div>

      <label className="grid gap-1 text-sm font-medium">
        Business
        <select
          name="businessProfileId"
          className="rounded-md border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent"
          disabled={!hasProfiles}
          required
        >
          {hasProfiles ? (
            profiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {profile.name}
              </option>
            ))
          ) : (
            <option>No profiles</option>
          )}
        </select>
      </label>

      <label className="grid gap-1 text-sm font-medium">
        Format
        <select
          name="contentFormatId"
          className="rounded-md border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent"
          disabled={!hasFormats}
          required
        >
          {hasFormats ? (
            formats.map((format) => (
              <option key={format.id} value={format.id}>
                {format.name}
              </option>
            ))
          ) : (
            <option>No formats</option>
          )}
        </select>
      </label>

      <button
        className="inline-flex w-fit items-center gap-2 rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-ink focus:ring-offset-2 disabled:hover:bg-ink"
        disabled={!canGenerate}
      >
        <Wand2 size={16} aria-hidden="true" />
        Generate draft
      </button>
    </form>
  );
}
