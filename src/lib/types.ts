export interface BillDTO {
  id: string;
  source: string;
  vendor: string;
  amount: number | null;
  currency: string;
  dueDate: string | null;
  category: string | null;
  isSubscription: boolean;
  frequency: string | null;
  status: string;
  notes: string | null;
  attachmentName: string | null;
  confidence: number | null;
}

export interface BillDetailDTO extends BillDTO {
  issueDate: string | null;
  invoiceNumber: string | null;
  hasAttachment: boolean;
}
