import type { BusinessProfile } from "@prisma/client";
import { saveBusinessProfile } from "@/app/actions/businessProfiles";

type ProfileField = keyof Pick<
  BusinessProfile,
  | "name"
  | "description"
  | "industry"
  | "targetAudience"
  | "geography"
  | "language"
  | "products"
  | "toneOfVoice"
  | "visualStyle"
  | "callToAction"
  | "restrictedTopics"
>;

const fields: Array<{ name: ProfileField; label: string; multiline?: boolean }> = [
  { name: "name", label: "Business name" },
  { name: "description", label: "Description", multiline: true },
  { name: "industry", label: "Industry" },
  { name: "targetAudience", label: "Target audience", multiline: true },
  { name: "geography", label: "Geography" },
  { name: "language", label: "Language" },
  { name: "products", label: "Products or services", multiline: true },
  { name: "toneOfVoice", label: "Tone of voice" },
  { name: "visualStyle", label: "Visual style", multiline: true },
  { name: "callToAction", label: "Call to action" },
  { name: "restrictedTopics", label: "Restricted topics", multiline: true }
];

export function ProfileForm({ profile }: { profile: BusinessProfile | null }) {
  return (
    <form action={saveBusinessProfile} className="grid gap-5 rounded-md border border-line bg-white p-5">
      <input type="hidden" name="id" value={profile?.id ?? "demo-profile"} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Business Profile</h1>
          <div className="mt-1 text-sm text-slate-600">{profile ? `Editing ${profile.name}` : "New profile"}</div>
        </div>
        <button className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2">
          Save profile
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {fields.map((field) => (
          <label key={field.name} className={field.multiline ? "grid gap-1 text-sm font-medium md:col-span-2" : "grid gap-1 text-sm font-medium"}>
            {field.label}
            {field.multiline ? (
              <textarea
                name={field.name}
                defaultValue={profile?.[field.name] ?? ""}
                className="min-h-20 rounded-md border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent"
                required
              />
            ) : (
              <input
                name={field.name}
                defaultValue={profile?.[field.name] ?? ""}
                className="rounded-md border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent"
                required
              />
            )}
          </label>
        ))}
      </div>
    </form>
  );
}
