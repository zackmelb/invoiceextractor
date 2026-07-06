"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { BillDetailDTO } from "@/lib/types";

const CATEGORIES = [
  "electricity",
  "gas",
  "water",
  "internet",
  "phone",
  "rent",
  "mortgage",
  "insurance",
  "credit card",
  "streaming",
  "subscription",
  "medical",
  "other",
];

function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

export function BillEditForm({ bill }: { bill: BillDetailDTO }) {
  const router = useRouter();
  const [form, setForm] = useState({
    vendor: bill.vendor,
    amount: bill.amount?.toString() ?? "",
    currency: bill.currency,
    dueDate: toDateInputValue(bill.dueDate),
    category: bill.category ?? "other",
    isSubscription: bill.isSubscription,
    frequency: bill.frequency ?? "monthly",
    notes: bill.notes ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await fetch(`/api/bills/${bill.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vendor: form.vendor,
          amount: form.amount,
          currency: form.currency,
          dueDate: form.dueDate || null,
          category: form.category,
          isSubscription: form.isSubscription,
          frequency: form.isSubscription ? form.frequency : null,
          notes: form.notes,
        }),
      });
      setSaved(true);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirm(`Remove "${bill.vendor}" from your bills? This can't be undone.`)) return;
    setDeleting(true);
    try {
      await fetch(`/api/bills/${bill.id}`, { method: "DELETE" });
      router.push("/dashboard");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  async function togglePaid() {
    const nextStatus = bill.status === "paid" ? "unpaid" : "paid";
    await fetch(`/api/bills/${bill.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    router.refresh();
  }

  const labelClass = "block text-lg font-semibold mb-1";
  const inputClass =
    "big-tap-target w-full rounded-lg border-2 border-slate-300 px-4 py-2 text-lg app-card";

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={togglePaid}
          className={
            "big-tap-target rounded-lg px-5 py-2 text-lg font-semibold " +
            (bill.status === "paid"
              ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
              : "bg-good-500 text-white hover:bg-good-700")
          }
        >
          {bill.status === "paid" ? "Mark as unpaid" : "Mark as paid"}
        </button>
        {bill.hasAttachment && (
          <a
            href={`/api/attachments/${bill.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="big-tap-target flex items-center rounded-lg bg-brand-50 px-5 py-2 text-lg font-semibold text-brand-800 hover:bg-brand-100"
          >
            View original file
          </a>
        )}
      </div>

      <div>
        <label className={labelClass} htmlFor="vendor">
          Who is this bill from?
        </label>
        <input
          id="vendor"
          className={inputClass}
          value={form.vendor}
          onChange={(e) => setForm({ ...form, vendor: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="amount">
            Amount due
          </label>
          <input
            id="amount"
            type="number"
            step="0.01"
            className={inputClass}
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="currency">
            Currency
          </label>
          <input
            id="currency"
            className={inputClass}
            value={form.currency}
            onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })}
          />
        </div>
      </div>

      <div>
        <label className={labelClass} htmlFor="dueDate">
          Due date
        </label>
        <input
          id="dueDate"
          type="date"
          className={inputClass}
          value={form.dueDate}
          onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
        />
      </div>

      <div>
        <label className={labelClass} htmlFor="category">
          Category
        </label>
        <select
          id="category"
          className={inputClass}
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="app-card flex flex-col gap-3 rounded-xl2 p-4">
        <label className="flex items-center gap-3 text-lg font-semibold">
          <input
            type="checkbox"
            className="h-6 w-6"
            checked={form.isSubscription}
            onChange={(e) => setForm({ ...form, isSubscription: e.target.checked })}
          />
          This is a recurring subscription
        </label>
        {form.isSubscription && (
          <div>
            <label className={labelClass} htmlFor="frequency">
              How often?
            </label>
            <select
              id="frequency"
              className={inputClass}
              value={form.frequency}
              onChange={(e) => setForm({ ...form, frequency: e.target.value })}
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
        )}
      </div>

      <div>
        <label className={labelClass} htmlFor="notes">
          Notes
        </label>
        <textarea
          id="notes"
          className={inputClass}
          rows={3}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={saving}
          className="big-tap-target rounded-lg bg-brand-600 px-6 py-3 text-lg font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
        {saved && <span className="text-lg text-good-700">Saved!</span>}
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className="big-tap-target ml-auto rounded-lg px-5 py-3 text-lg font-semibold text-bad-700 hover:bg-bad-100 disabled:opacity-60"
        >
          {deleting ? "Removing…" : "Remove this bill"}
        </button>
      </div>
    </form>
  );
}
