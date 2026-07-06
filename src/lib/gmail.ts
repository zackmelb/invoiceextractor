import { google } from "googleapis";
import { prisma } from "@/lib/prisma";

export class GmailNotConnectedError extends Error {
  constructor() {
    super("Gmail is not connected for this account yet.");
    this.name = "GmailNotConnectedError";
  }
}

async function getGmailClient(userId: string) {
  const account = await prisma.account.findFirst({
    where: { userId, provider: "google" },
  });

  if (!account?.refresh_token) {
    throw new GmailNotConnectedError();
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );
  oauth2Client.setCredentials({ refresh_token: account.refresh_token });

  return google.gmail({ version: "v1", auth: oauth2Client });
}

// A broad search that catches most household bills: statements, invoices,
// receipts, and anything from common billing senders. Beginners don't need
// to tune this — it errs on the side of finding more, and Claude filters
// out anything that isn't really a bill.
const BILL_SEARCH_QUERY =
  'newer_than:180d (invoice OR bill OR statement OR receipt OR payment OR "due date" OR subscription OR renewal) -category:social -category:promotions';

export interface GmailCandidate {
  messageId: string;
  subject: string;
  from: string;
  date: string;
  bodyText: string;
  attachments: { filename: string; mimeType: string; base64: string }[];
}

function decodeBase64Url(data: string): string {
  return Buffer.from(data, "base64").toString("utf-8");
}

function extractPlainText(payload: any): string {
  if (!payload) return "";

  if (payload.mimeType === "text/plain" && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }

  if (payload.mimeType === "text/html" && payload.body?.data && !payload.parts) {
    return decodeBase64Url(payload.body.data).replace(/<[^>]+>/g, " ");
  }

  if (payload.parts) {
    for (const part of payload.parts) {
      const text = extractPlainText(part);
      if (text) return text;
    }
  }

  return "";
}

function collectAttachmentParts(payload: any, out: any[] = []): any[] {
  if (!payload) return out;
  if (payload.filename && payload.body?.attachmentId) {
    const mime = payload.mimeType ?? "";
    if (
      mime === "application/pdf" ||
      mime.startsWith("image/")
    ) {
      out.push(payload);
    }
  }
  if (payload.parts) {
    for (const part of payload.parts) collectAttachmentParts(part, out);
  }
  return out;
}

export async function findCandidateBillEmails(
  userId: string,
  maxResults = 25
): Promise<GmailCandidate[]> {
  const gmail = await getGmailClient(userId);

  const list = await gmail.users.messages.list({
    userId: "me",
    q: BILL_SEARCH_QUERY,
    maxResults,
  });

  const messages = list.data.messages ?? [];
  const candidates: GmailCandidate[] = [];

  for (const m of messages) {
    if (!m.id) continue;

    const full = await gmail.users.messages.get({
      userId: "me",
      id: m.id,
      format: "full",
    });

    const headers = full.data.payload?.headers ?? [];
    const subject = headers.find((h) => h.name === "Subject")?.value ?? "(no subject)";
    const from = headers.find((h) => h.name === "From")?.value ?? "unknown sender";
    const date = headers.find((h) => h.name === "Date")?.value ?? "";

    const bodyText = extractPlainText(full.data.payload).slice(0, 6000);
    const attachmentParts = collectAttachmentParts(full.data.payload);

    const attachments: GmailCandidate["attachments"] = [];
    for (const part of attachmentParts.slice(0, 3)) {
      const attachmentId = part.body?.attachmentId;
      if (!attachmentId) continue;
      const attachment = await gmail.users.messages.attachments.get({
        userId: "me",
        messageId: m.id,
        id: attachmentId,
      });
      if (attachment.data.data) {
        attachments.push({
          filename: part.filename,
          mimeType: part.mimeType,
          // Gmail returns web-safe base64 (- and _ instead of + and /); normalize it.
          base64: attachment.data.data.replace(/-/g, "+").replace(/_/g, "/"),
        });
      }
    }

    candidates.push({ messageId: m.id, subject, from, date, bodyText, attachments });
  }

  return candidates;
}
