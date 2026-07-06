import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

const EDITABLE_FIELDS = [
  "vendor",
  "amount",
  "currency",
  "dueDate",
  "invoiceNumber",
  "category",
  "isSubscription",
  "frequency",
  "status",
  "notes",
] as const;

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  let userId: string;
  try {
    userId = await requireUserId();
  } catch {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const bill = await prisma.bill.findFirst({ where: { id: params.id, userId } });
  if (!bill) {
    return NextResponse.json({ error: "Bill not found." }, { status: 404 });
  }
  return NextResponse.json({ bill });
}

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  let userId: string;
  try {
    userId = await requireUserId();
  } catch {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const existing = await prisma.bill.findFirst({ where: { id: params.id, userId } });
  if (!existing) {
    return NextResponse.json({ error: "Bill not found." }, { status: 404 });
  }

  const body = await request.json();
  const data: Record<string, unknown> = {};

  for (const field of EDITABLE_FIELDS) {
    if (field in body) {
      data[field] = body[field];
    }
  }

  if (typeof data.dueDate === "string") {
    data.dueDate = data.dueDate ? new Date(data.dueDate as string) : null;
  }
  if (typeof data.amount === "string") {
    data.amount = data.amount === "" ? null : Number(data.amount);
  }

  if (data.status === "paid" && existing.status !== "paid") {
    data.paidAt = new Date();
  } else if (data.status === "unpaid") {
    data.paidAt = null;
  }

  const bill = await prisma.bill.update({ where: { id: params.id }, data });
  return NextResponse.json({ bill });
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  let userId: string;
  try {
    userId = await requireUserId();
  } catch {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const existing = await prisma.bill.findFirst({ where: { id: params.id, userId } });
  if (!existing) {
    return NextResponse.json({ error: "Bill not found." }, { status: 404 });
  }

  await prisma.bill.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
