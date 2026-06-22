import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppNav } from "@/components/AppNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "Content Factory",
  description: "Content Factory admin workflow"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppNav />
        <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-5 py-6">{children}</main>
      </body>
    </html>
  );
}
