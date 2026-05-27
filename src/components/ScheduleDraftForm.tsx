"use client";

import { useEffect, useState } from "react";
import { scheduleDraftAction } from "@/app/actions/drafts";

const PLATFORMS = ["Instagram", "TikTok", "YouTube"] as const;

export function toDatetimeLocalValue(date: Date) {
  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function toScheduledAtIso(localValue: string) {
  const date = new Date(localValue);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

export function ScheduleDraftForm({ draftId }: { draftId: string }) {
  const [localValue, setLocalValue] = useState("");

  useEffect(() => {
    setLocalValue(toDatetimeLocalValue(new Date(Date.now() + 60 * 60 * 1000)));
  }, []);

  return (
    <form action={scheduleDraftAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="draftId" value={draftId} />
      {PLATFORMS.map((platform) => (
        <input key={platform} type="hidden" name="platforms" value={platform} />
      ))}
      <input type="hidden" name="scheduledAt" value={toScheduledAtIso(localValue)} />
      <label htmlFor={`scheduledAt-${draftId}`} className="sr-only">
        Scheduled time
      </label>
      <input
        id={`scheduledAt-${draftId}`}
        type="datetime-local"
        value={localValue}
        onChange={(event) => setLocalValue(event.target.value)}
        className="rounded-md border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent"
        required
      />
      <button className="rounded-md bg-ink px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-ink focus:ring-offset-2">
        Schedule
      </button>
    </form>
  );
}
