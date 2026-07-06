import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { readUploadedFile } from "@/lib/storage";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  let userId: string;
  try {
    userId = await requireUserId();
  } catch {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const bill = await prisma.bill.findFirst({ where: { id: params.id, userId } });
  if (!bill?.attachmentPath) {
    return NextResponse.json({ error: "No attachment found for this bill." }, { status: 404 });
  }

  const fileBuffer = await readUploadedFile(bill.attachmentPath);

  return new NextResponse(new Uint8Array(fileBuffer), {
    headers: {
      "Content-Type": bill.attachmentMime ?? "application/octet-stream",
      "Content-Disposition": `inline; filename="${bill.attachmentName ?? "attachment"}"`,
    },
  });
}
