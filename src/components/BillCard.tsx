"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { billUrgency, formatFriendlyDate, formatMoney } from "@/lib/dates";
import type { BillDTO } from "@/lib/types";

const URGENCY_STYLES: Record<string, string> = {
  overdue: "border-l-8 border-l-bad-500",
  "due-soon": "border-l-8 border-l-warn-500",
  upcoming: "border-l-8 border-l-good-500",
  paid: "border-l-8 border-l-slate-300 opacity-70",
  "no-date": "border-l-8 border-l-slate-300",
};

const URGENCY_LABELS: Record<string, string> = {
  overdue: "Overdue",
  "due-soon": "Due soon",
  upcoming: "Upcoming",
  paid: "Paid",
  "no-date": "No due date found",
};

export function BillCard({ bill }: { bill: BillDTO }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const urgency = billUrgency(bill.dueDate, bill.status);

  async function togglePaid() {
    setBusy(true);
    try {
      const nextStatus = bill.status === "paid" ? "unpaid" : "paid";
      await fetch(`/api/bills/${bill.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`app-card rounded-xl2 p-5 ${URGENCY_STYLES[urgency]}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide app-card-secondary">
            {URGENCY_LABELS[urgency]}
            {bill.isSubscription ? " · Subscription" : ""}
          </p>
          <Link href={`/bills/${bill.id}`} className="mt-1 block text-2xl font-bold hover:underline">
            {bill.vendor}
          </Link>
          <p className="mt-1 text-lg app-card-secondary">{formatFriendlyDate(bill.dueDate)}</p>
        </div>

        <div className="text-right">
          <p className="text-3xl font-bold">{formatMoney(bill.amount, bill.currency)}</p>
          {bill.isSubscription && bill.frequency && (
            <p className="text-base app-card-secondary capitalize">{bill.frequency}</p>
          )}
          {bill.category && <p className="text-base app-card-secondary">{bill.category}</p>}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          onClick={togglePaid}
          disabled={busy}
          className={
            "big-tap-target rounded-lg px-5 py-2 text-lg font-semibold disabled:opacity-50 " +
            (bill.status === "paid"
              ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
              : "bg-good-500 text-white hover:bg-good-700")
          }
        >
          {bill.status === "paid" ? "Mark as unpaid" : "Mark as paid"}
        </button>
        <Link
          href={`/bills/${bill.id}`}
          className="big-tap-target flex items-center rounded-lg bg-brand-50 px-5 py-2 text-lg font-semibold text-brand-800 hover:bg-brand-100"
        >
          View details
        </Link>
      </div>
    </div>
  );
}
