"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function SyncButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function runSync() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/sync", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setMessage(
        data.added > 0
          ? `Found ${data.added} new bill${data.added === 1 ? "" : "s"} in your email.`
          : "All done — no new bills found in your email."
      );
      router.refresh();
    } catch {
      setMessage("Something went wrong. Please check your internet connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        onClick={runSync}
        disabled={busy}
        className="big-tap-target rounded-lg bg-brand-600 px-5 py-3 text-lg font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
      >
        {busy ? "Checking your email…" : "Check email for new bills"}
      </button>
      {message && <p className="text-base app-card-secondary" role="status">{message}</p>}
    </div>
  );
}
