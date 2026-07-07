"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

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

const labelClass = "block text-lg font-semibold mb-1";
const inputClass = "big-tap-target w-full rounded-lg border-2 border-slate-300 px-4 py-2 text-lg app-card";

export function ManualBillForm() {
  const router = useRouter();
  const [form, setForm] = useState({
    vendor: "",
    amount: "",
    currency: "USD",
    dueDate: "",
    category: "other",
    isSubscription: false,
    frequency: "monthly",
    notes: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vendor: form.vendor,
          amount: form.amount,
          currency: form.currency,
          dueDate: form.dueDate || null,
          category: form.category,
          isSubscription: form.isSubscription,
          frequency: form.frequency,
          notes: form.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      router.push(`/bills/${data.bill.id}`);
      router.refresh();
    } catch {
      setError("Something went wrong. Please check your internet connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {error && (
        <p className="app-card rounded-lg border-l-8 border-l-bad-500 p-4 text-lg" role="alert">
          {error}
        </p>
      )}

      <div>
        <label className={labelClass} htmlFor="m-vendor">
          Who is this bill from?
        </label>
        <input
          id="m-vendor"
          required
          className={inputClass}
          placeholder="e.g. Con Edison, Netflix, City Water Dept"
          value={form.vendor}
          onChange={(e) => setForm({ ...form, vendor: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="m-amount">
            Amount due
          </label>
          <input
            id="m-amount"
            type="number"
            step="0.01"
            className={inputClass}
            placeholder="0.00"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="m-currency">
            Currency
          </label>
          <input
            id="m-currency"
            className={inputClass}
            value={form.currency}
            onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })}
          />
        </div>
      </div>

      <div>
        <label className={labelClass} htmlFor="m-dueDate">
          Due date
        </label>
        <input
          id="m-dueDate"
          type="date"
          className={inputClass}
          value={form.dueDate}
          onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
        />
      </div>

      <div>
        <label className={labelClass} htmlFor="m-category">
          Category
        </label>
        <select
          id="m-category"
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
            <label className={labelClass} htmlFor="m-frequency">
              How often?
            </label>
            <select
              id="m-frequency"
              className={inputClass}
              value={form.frequency}
              onChange={(e) => setForm({ ...form, frequency: e.target.value })}
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly (once a year)</option>
            </select>
          </div>
        )}
      </div>

      <div>
        <label className={labelClass} htmlFor="m-notes">
          Notes
        </label>
        <textarea
          id="m-notes"
          className={inputClass}
          rows={3}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="big-tap-target rounded-lg bg-brand-600 px-6 py-3 text-lg font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
      >
        {saving ? "Saving…" : "Add this bill"}
      </button>
    </form>
  );
}
