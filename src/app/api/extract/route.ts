import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { extractBills } from "@/lib/extraction";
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
    extracted = await extractBills({
      attachment: { filename: file.name, mimeType: file.type, base64 },
    });
  } catch (err) {
    console.error("Extraction failed", err);
    return NextResponse.json(
      { error: "We couldn't read that file. Please try a clearer photo or a different file." },
      { status: 500 }
    );
  }

  if (extracted.length === 0) {
    return NextResponse.json(
      { error: "We couldn't find any bills or subscriptions in that file. Please try a different file, or add it by hand." },
      { status: 422 }
    );
  }

  // One file (e.g. a photo or a single-page statement) can list several bills or
  // subscriptions — every one found gets saved, all pointing back at the same
  // uploaded file so the original can still be viewed from each entry.
  const attachmentPath = await saveUploadedFile(userId, file.name, base64);

  const bills = await Promise.all(
    extracted
      .filter((item) => item.isBill)
      .map((item) =>
        prisma.bill.create({
          data: {
            userId,
            source: "upload",
            attachmentName: file.name,
            attachmentPath,
            attachmentMime: file.type,
            vendor: item.vendor,
            amount: item.amount,
            currency: item.currency,
            dueDate: item.dueDate ? new Date(item.dueDate) : null,
            issueDate: item.issueDate ? new Date(item.issueDate) : null,
            invoiceNumber: item.invoiceNumber,
            category: item.category,
            isSubscription: item.isSubscription,
            frequency: item.frequency,
            confidence: item.confidence,
            notes: item.summary,
          },
        })
      )
  );

  if (bills.length === 0) {
    return NextResponse.json(
      {
        error:
          "We saved the file, but couldn't confidently tell it was a bill or subscription. Please add the details by hand instead.",
      },
      { status: 422 }
    );
  }

  return NextResponse.json({ bills, wasRecognizedAsBill: true });
}
