import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/session";
import { billUrgency, formatMoney, monthlyEquivalent } from "@/lib/dates";
import { StatCard } from "@/components/StatCard";
import { BillCard } from "@/components/BillCard";
import { SyncButton } from "@/components/SyncButton";
import type { BillDTO } from "@/lib/types";

export default async function DashboardPage() {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");

  const bills = await prisma.bill.findMany({
    where: { userId },
    orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
  });

  const dtos: BillDTO[] = bills.map((b) => ({
    id: b.id,
    source: b.source,
    vendor: b.vendor,
    amount: b.amount,
    currency: b.currency,
    dueDate: b.dueDate ? b.dueDate.toISOString() : null,
    category: b.category,
    isSubscription: b.isSubscription,
    frequency: b.frequency,
    status: b.status,
    notes: b.notes,
    attachmentName: b.attachmentName,
    confidence: b.confidence,
  }));

  const unpaid = dtos.filter((b) => b.status !== "paid");
  const overdue = unpaid.filter((b) => billUrgency(b.dueDate, b.status) === "overdue");
  const dueSoon = unpaid.filter((b) => billUrgency(b.dueDate, b.status) === "due-soon");
  const monthlyTotal = dtos
    .filter((b) => b.isSubscription)
    .reduce((sum, b) => sum + monthlyEquivalent(b.amount, b.frequency), 0);

  const sortedUnpaid = [...unpaid].sort((a, b) => {
    const order = ["overdue", "due-soon", "upcoming", "no-date"];
    return order.indexOf(billUrgency(a.dueDate, a.status)) - order.indexOf(billUrgency(b.dueDate, b.status));
  });
  const paid = dtos.filter((b) => b.status === "paid");

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold sm:text-4xl">My Bills</h1>
        <SyncButton />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Overdue" value={String(overdue.length)} tone={overdue.length > 0 ? "bad" : "neutral"} />
        <StatCard label="Due within 7 days" value={String(dueSoon.length)} tone={dueSoon.length > 0 ? "warn" : "neutral"} />
        <StatCard label="Monthly subscriptions" value={formatMoney(monthlyTotal)} tone="neutral" />
      </div>

      {dtos.length === 0 ? (
        <div className="app-card rounded-xl2 p-8 text-center">
          <p className="text-xl font-semibold">No bills yet</p>
          <p className="mt-2 text-lg app-card-secondary">
            Click &quot;Check email for new bills&quot; above, or add one yourself.
          </p>
          <Link
            href="/upload"
            className="big-tap-target mt-4 inline-block rounded-lg bg-brand-600 px-6 py-3 text-lg font-semibold text-white hover:bg-brand-700"
          >
            Add a bill by photo or PDF
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {sortedUnpaid.map((bill) => (
            <BillCard key={bill.id} bill={bill} />
          ))}
        </div>
      )}

      {paid.length > 0 && (
        <details className="app-card rounded-xl2 p-5">
          <summary className="cursor-pointer text-xl font-semibold">
            Paid bills ({paid.length})
          </summary>
          <div className="mt-4 flex flex-col gap-4">
            {paid.map((bill) => (
              <BillCard key={bill.id} bill={bill} />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
