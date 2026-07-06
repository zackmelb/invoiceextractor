import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { extractBill } from "@/lib/claude";
import { saveUploadedFile } from "@/lib/storage";

const ALLOWED_MIME = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp", "image/heic"]);
const MAX_BYTES = 15 * 1024 * 1024; // 15 MB

export async function POST(request: Request) {
  let userId: string;
  try {
    userId = await requireUserId();
  } catch {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Please choose a photo or PDF of your bill." }, { status: 400 });
  }

  if (!ALLOWED_MIME.has(file.type)) {
    return NextResponse.json(
      { error: "That file type isn't supported. Please use a photo (JPG, PNG) or a PDF." },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "That file is too large. Please use a file under 15 MB." }, { status: 400 });
  }

  const arrayBuffer = await file.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");

  let extracted;
  try {
    extracted = await extractBill({
      attachment: { filename: file.name, mimeType: file.type, base64 },
    });
  } catch (err) {
    console.error("Extraction failed", err);
    return NextResponse.json(
      { error: "We couldn't read that file. Please try a clearer photo or a different file." },
      { status: 500 }
    );
  }

  const attachmentPath = await saveUploadedFile(userId, file.name, base64);

  const bill = await prisma.bill.create({
    data: {
      userId,
      source: "upload",
      attachmentName: file.name,
      attachmentPath,
      attachmentMime: file.type,
      vendor: extracted.vendor,
      amount: extracted.amount,
      currency: extracted.currency,
      dueDate: extracted.dueDate ? new Date(extracted.dueDate) : null,
      issueDate: extracted.issueDate ? new Date(extracted.issueDate) : null,
      invoiceNumber: extracted.invoiceNumber,
      category: extracted.category,
      isSubscription: extracted.isSubscription,
      frequency: extracted.frequency,
      confidence: extracted.confidence,
      notes: extracted.summary,
    },
  });

  return NextResponse.json({ bill, wasRecognizedAsBill: extracted.isBill });
}
