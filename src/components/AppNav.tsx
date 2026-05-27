import Link from "next/link";
import { CalendarDays, Factory, FileVideo, Settings } from "lucide-react";

const links = [
  { href: "/", label: "Dashboard", Icon: Factory },
  { href: "/profiles", label: "Profile", Icon: Settings },
  { href: "/drafts", label: "Drafts", Icon: FileVideo },
  { href: "/schedule", label: "Schedule", Icon: CalendarDays }
] as const;

export function AppNav() {
  return (
    <nav className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="text-lg font-semibold tracking-normal text-ink">
          Content Factory
        </Link>
        <div className="flex flex-wrap gap-1">
          {links.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-ink hover:bg-paper focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
