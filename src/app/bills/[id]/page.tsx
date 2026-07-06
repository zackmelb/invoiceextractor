import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/session";
import { BillEditForm } from "@/components/BillEditForm";
import type { BillDetailDTO } from "@/lib/types";

export default async function BillDetailPage({ params }: { params: { id: string } }) {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");

  const bill = await prisma.bill.findFirst({ where: { id: params.id, userId } });
  if (!bill) notFound();

  const dto: BillDetailDTO = {
    id: bill.id,
    source: bill.source,
    vendor: bill.vendor,
    amount: bill.amount,
    currency: bill.currency,
    dueDate: bill.dueDate ? bill.dueDate.toISOString() : null,
    issueDate: bill.issueDate ? bill.issueDate.toISOString() : null,
    invoiceNumber: bill.invoiceNumber,
    category: bill.category,
    isSubscription: bill.isSubscription,
    frequency: bill.frequency,
    status: bill.status,
    notes: bill.notes,
    attachmentName: bill.attachmentName,
    hasAttachment: Boolean(bill.attachmentPath),
    confidence: bill.confidence,
  };

  return (
    <div className="flex flex-col gap-6">
      <Link href="/dashboard" className="text-lg font-semibold text-brand-700 hover:underline">
        ← Back to my bills
      </Link>

      <h1 className="text-3xl font-bold sm:text-4xl">{dto.vendor}</h1>

      {dto.confidence !== null && dto.confidence < 0.6 && (
        <p className="app-card rounded-lg border-l-8 border-l-warn-500 p-4 text-lg">
          We weren&apos;t fully sure about these details — please double-check them against the
          original bill.
        </p>
      )}

      <BillEditForm bill={dto} />
    </div>
  );
}
