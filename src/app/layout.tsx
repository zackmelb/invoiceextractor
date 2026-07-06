import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { Providers } from "./providers";
import { Nav } from "@/components/Nav";

export const metadata: Metadata = {
  title: "Bill & Invoice Tracker",
  description: "A simple way to keep track of your bills, invoices, and subscriptions.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = cookies();
  const fontSize = cookieStore.get("fontSize")?.value ?? "normal";
  const contrast = cookieStore.get("highContrast")?.value === "true" ? "high" : "normal";

  return (
    <html lang="en" data-font-size={fontSize} data-contrast={contrast}>
      <body className="min-h-screen">
        <Providers>
          <Nav />
          <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
