import { demoCompanies } from "@/lib/demo-companies";
import { formatPlanPrice } from "@/lib/demo-subscription-plans";
import { demoPlatformInvoices } from "@/lib/demo-platform-invoices";

export type PaymentStatus =
  | "Successful"
  | "Pending"
  | "Failed"
  | "Refunded";

export type PaymentMethod =
  | "Card"
  | "Bank Transfer"
  | "Paystack"
  | "Flutterwave"
  | "Bachs";

export type PaymentTransactionRecord = {
  id: string;
  reference: string;
  companyId: string;
  companyName: string;
  companyEmail: string;
  companyInitials: string;
  companyAccent: string;
  invoiceId: string | null;
  invoiceNumber: string | null;
  amount: number;
  currency: "NGN";
  status: PaymentStatus;
  method: PaymentMethod;
  channel: string;
  processedAt: string;
  processedAtIso: string;
  failureReason: string | null;
  refundedAt: string | null;
};

export type PaymentQuickTab =
  | "all"
  | "successful"
  | "pending"
  | "failed"
  | "refunded";

export const paymentQuickTabs: { id: PaymentQuickTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "successful", label: "Successful" },
  { id: "pending", label: "Pending" },
  { id: "failed", label: "Failed" },
  { id: "refunded", label: "Refunded" },
];

export const paymentStatusOptions: PaymentStatus[] = [
  "Successful",
  "Pending",
  "Failed",
  "Refunded",
];

export const paymentMethodOptions: PaymentMethod[] = [
  "Card",
  "Bank Transfer",
  "Paystack",
  "Flutterwave",
  "Bachs",
];

function formatDisplayDate(iso: string) {
  const date = new Date(iso);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDisplayDateTime(iso: string) {
  const date = new Date(iso);
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const companyById = Object.fromEntries(
  demoCompanies.map((company) => [company.id, company]),
);

const invoiceByNumber = Object.fromEntries(
  demoPlatformInvoices.map((invoice) => [invoice.invoiceNumber, invoice]),
);

type Seed = {
  reference: string;
  companyId: string;
  invoiceNumber: string | null;
  amount: number;
  status: PaymentStatus;
  method: PaymentMethod;
  channel: string;
  processedAtIso: string;
  failureReason?: string;
  refundedAt?: string;
};

const seeds: Seed[] = [
  {
    reference: "WV-PAY-9F2A81",
    companyId: "c1",
    invoiceNumber: "WV-INV-2026-0041",
    amount: 280000,
    status: "Successful",
    method: "Paystack",
    channel: "card",
    processedAtIso: "2026-12-05T09:14:00",
  },
  {
    reference: "WV-PAY-7C11D0",
    companyId: "c2",
    invoiceNumber: "WV-INV-2026-0038",
    amount: 1200000,
    status: "Successful",
    method: "Bank Transfer",
    channel: "bank_transfer",
    processedAtIso: "2026-12-08T11:02:00",
  },
  {
    reference: "WV-PAY-3AA902",
    companyId: "c4",
    invoiceNumber: "WV-INV-2026-0044",
    amount: 120000,
    status: "Pending",
    method: "Flutterwave",
    channel: "ussd",
    processedAtIso: "2026-12-12T16:40:00",
  },
  {
    reference: "WV-PAY-55BE10",
    companyId: "c3",
    invoiceNumber: "WV-INV-2026-0032",
    amount: 45000,
    status: "Failed",
    method: "Card",
    channel: "card",
    processedAtIso: "2026-11-10T08:22:00",
    failureReason: "Insufficient funds",
  },
  {
    reference: "WV-PAY-881FC4",
    companyId: "c9",
    invoiceNumber: "WV-INV-2026-0029",
    amount: 1200000,
    status: "Successful",
    method: "Paystack",
    channel: "card",
    processedAtIso: "2026-10-22T13:18:00",
  },
  {
    reference: "WV-PAY-2D90EE",
    companyId: "c11",
    invoiceNumber: "WV-INV-2026-0035",
    amount: 45000,
    status: "Successful",
    method: "Flutterwave",
    channel: "bank_transfer",
    processedAtIso: "2026-12-01T10:05:00",
  },
  {
    reference: "WV-PAY-6E44AB",
    companyId: "c7",
    invoiceNumber: "WV-INV-2026-0039",
    amount: 280000,
    status: "Pending",
    method: "Bank Transfer",
    channel: "bank_transfer",
    processedAtIso: "2026-12-04T15:11:00",
  },
  {
    reference: "WV-PAY-1B77C9",
    companyId: "c1",
    invoiceNumber: "WV-INV-2026-0024",
    amount: 280000,
    status: "Successful",
    method: "Card",
    channel: "card",
    processedAtIso: "2026-11-04T09:48:00",
  },
  {
    reference: "WV-PAY-0F38DA",
    companyId: "c8",
    invoiceNumber: "WV-INV-2026-0018",
    amount: 120000,
    status: "Refunded",
    method: "Paystack",
    channel: "card",
    processedAtIso: "2026-09-18T12:30:00",
    refundedAt: "20 Sep 2026",
  },
  {
    reference: "WV-PAY-44CD21",
    companyId: "c3",
    invoiceNumber: "WV-INV-2026-0042",
    amount: 45000,
    status: "Failed",
    method: "Paystack",
    channel: "ussd",
    processedAtIso: "2026-12-09T18:02:00",
    failureReason: "Gateway timeout",
  },
  {
    reference: "WV-PAY-A912F3",
    companyId: "c5",
    invoiceNumber: "WV-INV-2026-0021",
    amount: 8500000,
    status: "Successful",
    method: "Bank Transfer",
    channel: "bank_transfer",
    processedAtIso: "2026-09-05T14:20:00",
  },
  {
    reference: "WV-PAY-B20188",
    companyId: "c12",
    invoiceNumber: "WV-INV-2026-0012",
    amount: 9200000,
    status: "Successful",
    method: "Flutterwave",
    channel: "card",
    processedAtIso: "2026-07-16T11:44:00",
  },
  {
    reference: "WV-PAY-C77301",
    companyId: "c7",
    invoiceNumber: "WV-INV-2026-0047",
    amount: 280000,
    status: "Pending",
    method: "Card",
    channel: "card",
    processedAtIso: "2026-12-12T08:55:00",
  },
  {
    reference: "WV-PAY-D44019",
    companyId: "c6",
    invoiceNumber: null,
    amount: 45000,
    status: "Failed",
    method: "Paystack",
    channel: "card",
    processedAtIso: "2026-12-11T19:10:00",
    failureReason: "Card declined by issuer",
  },
  {
    reference: "WV-PAY-E11870",
    companyId: "c4",
    invoiceNumber: null,
    amount: 120000,
    status: "Refunded",
    method: "Flutterwave",
    channel: "card",
    processedAtIso: "2026-11-20T16:00:00",
    refundedAt: "22 Nov 2026",
  },
];

export const demoPaymentTransactions: PaymentTransactionRecord[] = seeds
  .map((seed, index) => {
    const company = companyById[seed.companyId];
    if (!company) return null;

    const invoice = seed.invoiceNumber
      ? invoiceByNumber[seed.invoiceNumber]
      : null;

    return {
      id: `txn_${index + 1}`,
      reference: seed.reference,
      companyId: company.id,
      companyName: company.name,
      companyEmail: company.email,
      companyInitials: company.initials,
      companyAccent: company.accent,
      invoiceId: invoice?.id ?? null,
      invoiceNumber: seed.invoiceNumber,
      amount: seed.amount,
      currency: "NGN" as const,
      status: seed.status,
      method: seed.method,
      channel: seed.channel,
      processedAt: formatDisplayDateTime(seed.processedAtIso),
      processedAtIso: seed.processedAtIso,
      failureReason: seed.failureReason ?? null,
      refundedAt: seed.refundedAt ?? null,
    };
  })
  .filter((item): item is PaymentTransactionRecord => item !== null)
  .sort((a, b) => b.processedAtIso.localeCompare(a.processedAtIso));

export function formatPaymentAmount(amount: number) {
  return formatPlanPrice(amount);
}

export function formatPaymentDay(iso: string) {
  return formatDisplayDate(iso);
}
