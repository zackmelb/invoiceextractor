import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

export async function GET() {
  let userId: string;
  try {
    userId = await requireUserId();
  } catch {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const bills = await prisma.bill.findMany({
    where: { userId },
    orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ bills });
}

export async function POST(request: Request) {
  let userId: string;
  try {
    userId = await requireUserId();
  } catch {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const body = await request.json();
  const vendor = typeof body.vendor === "string" ? body.vendor.trim() : "";

  if (!vendor) {
    return NextResponse.json({ error: "Please enter who the bill is from." }, { status: 400 });
  }

  const amount =
    body.amount === "" || body.amount === null || body.amount === undefined
      ? null
      : Number(body.amount);
  if (amount !== null && !Number.isFinite(amount)) {
    return NextResponse.json({ error: "Please enter a valid amount." }, { status: 400 });
  }

  const isSubscription = Boolean(body.isSubscription);

  const bill = await prisma.bill.create({
    data: {
      userId,
      source: "manual",
      vendor,
      amount,
      currency: typeof body.currency === "string" && body.currency ? body.currency : "USD",
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      category: typeof body.category === "string" && body.category ? body.category : "other",
      isSubscription,
      frequency: isSubscription ? (body.frequency ?? "monthly") : null,
      notes: typeof body.notes === "string" ? body.notes : null,
      confidence: 1,
    },
  });

  return NextResponse.json({ bill });
}
