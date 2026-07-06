import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/session";
import { formatMoney, monthlyEquivalent } from "@/lib/dates";
import { StatCard } from "@/components/StatCard";
import { BillCard } from "@/components/BillCard";
import type { BillDTO } from "@/lib/types";

export default async function SubscriptionsPage() {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");

  const bills = await prisma.bill.findMany({
    where: { userId, isSubscription: true },
    orderBy: [{ dueDate: "asc" }],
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

  const monthlyTotal = dtos.reduce((sum, b) => sum + monthlyEquivalent(b.amount, b.frequency), 0);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">Subscriptions</h1>
        <p className="mt-2 text-lg app-card-secondary">
          Things you pay regularly — like streaming services, memberships, or insurance.
        </p>
      </div>

      <StatCard label="Total per month" value={formatMoney(monthlyTotal)} tone="neutral" />

      {dtos.length === 0 ? (
        <div className="app-card rounded-xl2 p-8 text-center">
          <p className="text-xl font-semibold">No subscriptions found yet</p>
          <p className="mt-2 text-lg app-card-secondary">
            When you add a bill, mark it as a subscription and it will show up here.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {dtos.map((bill) => (
            <BillCard key={bill.id} bill={bill} />
          ))}
        </div>
      )}
    </div>
  );
}
