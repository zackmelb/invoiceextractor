import Anthropic from "@anthropic-ai/sdk";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5";

let client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!client) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error(
        "ANTHROPIC_API_KEY is not set. Add it to your .env file — see README.md."
      );
    }
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return client;
}

export interface ExtractionAttachment {
  filename: string;
  mimeType: string; // application/pdf or image/*
  base64: string;
}

export interface ExtractedBill {
  isBill: boolean;
  vendor: string;
  amount: number | null;
  currency: string;
  dueDate: string | null; // ISO yyyy-mm-dd
  issueDate: string | null;
  invoiceNumber: string | null;
  category: string;
  isSubscription: boolean;
  frequency: "weekly" | "monthly" | "yearly" | "one-time" | null;
  confidence: number;
  summary: string;
}

const BILL_ITEM_SCHEMA = {
  type: "object",
  properties: {
    is_bill: {
      type: "boolean",
      description:
        "True if this line item is actually a bill, invoice, receipt, or subscription that a person owes or paid money for. False for newsletters, promotions, shipping notices, or anything unrelated to owing/paying money.",
    },
    vendor: {
      type: "string",
      description: "The company or person the bill is from, in plain everyday language (e.g. 'Con Edison', 'Netflix', 'City Water Dept').",
    },
    amount: {
      type: ["number", "null"],
      description: "The amount due for ONE billing cycle, as a plain number with no currency symbol (e.g. 84.32). If a document shows both an original price and a converted price, use the converted price in the main billing currency. Null if not found.",
    },
    currency: {
      type: "string",
      description: "3-letter ISO currency code, e.g. USD, EUR, GBP, AUD. Default to USD if unclear.",
    },
    due_date: {
      type: ["string", "null"],
      description: "The date payment is next due, formatted as YYYY-MM-DD. If only a relative or partial date is given (e.g. 'in 6 days', 'next month'), resolve it to a real date using the document's own reference date if one is shown. Null if no due date can be determined.",
    },
    issue_date: {
      type: ["string", "null"],
      description: "The date the bill/invoice was issued or sent, formatted as YYYY-MM-DD. Null if unknown.",
    },
    invoice_number: {
      type: ["string", "null"],
      description: "Invoice, account, or reference number if present, else null.",
    },
    category: {
      type: "string",
      description:
        "A simple, everyday category such as: electricity, gas, water, internet, phone, rent, mortgage, insurance, credit card, streaming, subscription, medical, other.",
    },
    is_subscription: {
      type: "boolean",
      description: "True if this looks like a recurring subscription or membership (streaming service, gym, software, app, etc.) rather than a one-time bill.",
    },
    frequency: {
      type: ["string", "null"],
      enum: ["weekly", "monthly", "yearly", "one-time", null],
      description: "How often this bill recurs. Use 'yearly' for anything billed annually/once a year, even if the document also lists a monthly-equivalent amount. Use 'one-time' for a single receipt/invoice with no recurrence.",
    },
    confidence: {
      type: "number",
      description: "Your confidence from 0 to 1 that the extracted fields (especially amount and due date) are correct.",
    },
    summary: {
      type: "string",
      description:
        "One short, plain-language sentence a beginner or elderly person could read at a glance, e.g. 'Electric bill from Con Edison, $84.32 due August 12.'",
    },
  },
  required: [
    "is_bill",
    "vendor",
    "amount",
    "currency",
    "due_date",
    "issue_date",
    "invoice_number",
    "category",
    "is_subscription",
    "frequency",
    "confidence",
    "summary",
  ],
} as const;

const RECORD_BILLS_TOOL: Anthropic.Tool = {
  name: "record_bills",
  description:
    "Record the structured details of every household bill, invoice, receipt, or subscription found in the given content. Most content contains a single bill — call this with a one-item list. Some content (like a subscription tracker, bank/card statement, or summary table) lists many bills or subscriptions at once — in that case, call this once with one list item per distinct bill/subscription found. Always call this tool exactly once with your best-effort answer, even if some fields are uncertain.",
  input_schema: {
    type: "object",
    properties: {
      bills: {
        type: "array",
        description: "One entry per distinct bill, invoice, receipt, or subscription found in the content.",
        items: BILL_ITEM_SCHEMA,
      },
    },
    required: ["bills"],
  },
};

const SYSTEM_PROMPT = `You help elderly and non-technical users keep track of their household bills and subscriptions.
You will be given the text of an email and/or a scanned bill image/PDF/table.
Carefully read it and extract the key facts a person needs to know: who each bill is from, how much they owe, and when it's due.
Most documents describe a single bill. Some documents (a subscription audit, a bank statement, a summary table) list many bills or subscriptions at once — extract every one of them as a separate entry, not just the first or the total.
Prefer clarity and plain language over jargon. If information is missing, use null rather than guessing wildly.
Always respond by calling the record_bills tool exactly once.`;

export async function extractBills(input: {
  emailContext?: { subject: string; from: string; date: string; bodyText: string };
  attachment?: ExtractionAttachment;
}): Promise<ExtractedBill[]> {
  const content: Anthropic.MessageParam["content"] = [];

  if (input.emailContext) {
    const { subject, from, date, bodyText } = input.emailContext;
    content.push({
      type: "text",
      text: `Email metadata:\nFrom: ${from}\nSubject: ${subject}\nDate: ${date}\n\nEmail body:\n${bodyText || "(no plain text body)"}`,
    });
  }

  if (input.attachment) {
    const { mimeType, base64, filename } = input.attachment;
    content.push({ type: "text", text: `Attachment filename: ${filename}` });
    if (mimeType === "application/pdf") {
      content.push({
        type: "document",
        source: { type: "base64", media_type: "application/pdf", data: base64 },
      });
    } else if (mimeType.startsWith("image/")) {
      content.push({
        type: "image",
        source: { type: "base64", media_type: mimeType as any, data: base64 },
      });
    }
  }

  if (content.length === 0) {
    throw new Error("extractBills called with no email context or attachment");
  }

  const anthropic = getClient();
  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    tools: [RECORD_BILLS_TOOL],
    tool_choice: { type: "tool", name: "record_bills" },
    messages: [{ role: "user", content }],
  });

  const toolUse = response.content.find(
    (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
  );

  if (!toolUse) {
    throw new Error("Claude did not return a structured extraction");
  }

  const rawBills = (toolUse.input as { bills?: unknown[] }).bills;
  if (!Array.isArray(rawBills) || rawBills.length === 0) {
    return [];
  }

  return rawBills.map((item) => {
    const raw = (item ?? {}) as Record<string, unknown>;
    return {
      isBill: Boolean(raw.is_bill),
      vendor: String(raw.vendor ?? "Unknown"),
      amount: typeof raw.amount === "number" ? raw.amount : null,
      currency: typeof raw.currency === "string" && raw.currency ? raw.currency : "USD",
      dueDate: (raw.due_date as string | null) ?? null,
      issueDate: (raw.issue_date as string | null) ?? null,
      invoiceNumber: (raw.invoice_number as string | null) ?? null,
      category: typeof raw.category === "string" ? raw.category : "other",
      isSubscription: Boolean(raw.is_subscription),
      frequency: (raw.frequency as ExtractedBill["frequency"]) ?? null,
      confidence: typeof raw.confidence === "number" ? raw.confidence : 0.5,
      summary: typeof raw.summary === "string" ? raw.summary : "",
    };
  });
}
