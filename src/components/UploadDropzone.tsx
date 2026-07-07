"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export function UploadDropzone() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleFile(file: File) {
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/extract", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      const bills: { id: string }[] = data.bills ?? [];
      if (bills.length > 1) {
        setSuccess(`Got it! We found ${bills.length} bills and subscriptions in that file and added them all.`);
        setTimeout(() => router.push("/dashboard"), 1200);
      } else {
        setSuccess("Got it! We read your bill and added it to your list.");
        setTimeout(() => router.push(`/bills/${bills[0].id}`), 1200);
      }
      router.refresh();
    } catch {
      setError("Something went wrong. Please check your internet connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) handleFile(file);
        }}
        className={
          "app-card flex flex-col items-center justify-center gap-4 rounded-xl2 border-4 border-dashed p-10 text-center transition-colors " +
          (dragging ? "border-brand-500 bg-brand-50" : "")
        }
      >
        <p className="text-xl font-semibold">Drag a photo or PDF of your bill here</p>
        <p className="text-lg app-card-secondary">— or —</p>
        <button
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="big-tap-target rounded-lg bg-brand-600 px-6 py-3 text-lg font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {busy ? "Reading your bill…" : "Choose a file"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,image/png,image/jpeg,image/webp,image/heic"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />
      </div>

      {error && (
        <p className="app-card rounded-lg border-l-8 border-l-bad-500 p-4 text-lg" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="app-card rounded-lg border-l-8 border-l-good-500 p-4 text-lg" role="status">
          {success}
        </p>
      )}
    </div>
  );
}
