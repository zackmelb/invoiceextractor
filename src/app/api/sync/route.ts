import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { findCandidateBillEmails, GmailNotConnectedError } from "@/lib/gmail";
import { extractBills } from "@/lib/extraction";
import { saveUploadedFile } from "@/lib/storage";

const MAX_EMAILS_PER_SYNC = 20;

export async function POST() {
  let userId: string;
  try {
    userId = await requireUserId();
  } catch {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  let candidates;
  try {
    candidates = await findCandidateBillEmails(userId, MAX_EMAILS_PER_SYNC);
  } catch (err) {
    if (err instanceof GmailNotConnectedError) {
      return NextResponse.json(
        { error: "Gmail isn't connected yet. Go to Settings and connect your Google account." },
        { status: 400 }
      );
    }
    console.error("Gmail sync failed", err);
    return NextResponse.json({ error: "Couldn't read your Gmail inbox. Please try again." }, { status: 500 });
  }

  const existing = await prisma.bill.findMany({
    where: { userId, gmailMessageId: { in: candidates.map((c) => c.messageId) } },
    select: { gmailMessageId: true },
  });
  const alreadySeen = new Set(existing.map((b) => b.gmailMessageId));

  let added = 0;
  let skippedNotBills = 0;
  const errors: string[] = [];

  for (const candidate of candidates) {
    if (alreadySeen.has(candidate.messageId)) continue;

    try {
      const attachment = candidate.attachments[0];
      // A single email can be a plain one-off bill, or it can be a forwarded
      // statement/subscription summary listing several bills at once — either
      // way, every bill found gets its own row.
      const extractedList = await extractBills({
        emailContext: {
          subject: candidate.subject,
          from: candidate.from,
          date: candidate.date,
          bodyText: candidate.bodyText,
        },
        attachment: attachment
          ? { filename: attachment.filename, mimeType: attachment.mimeType, base64: attachment.base64 }
          : undefined,
      });

      const bills = extractedList.filter((item) => item.isBill);

      if (bills.length === 0) {
        skippedNotBills += 1;
        continue;
      }

      let attachmentPath: string | null = null;
      if (attachment) {
        attachmentPath = await saveUploadedFile(userId, attachment.filename, attachment.base64);
      }

      for (const extracted of bills) {
        await prisma.bill.create({
          data: {
            userId,
            source: "gmail",
            gmailMessageId: candidate.messageId,
            attachmentName: attachment?.filename ?? null,
            attachmentPath,
            attachmentMime: attachment?.mimeType ?? null,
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
            rawExtractedText: candidate.bodyText,
            notes: extracted.summary,
          },
        });
        added += 1;
      }
    } catch (err) {
      console.error("Failed to process email", candidate.messageId, err);
      errors.push(candidate.subject);
    }
  }

  await prisma.user.update({ where: { id: userId }, data: { lastSyncedAt: new Date() } });

  return NextResponse.json({
    scanned: candidates.length,
    added,
    skippedNotBills,
    failed: errors.length,
  });
}
