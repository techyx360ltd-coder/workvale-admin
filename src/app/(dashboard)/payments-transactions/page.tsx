import { Topbar } from "@/components/dashboard/topbar";
import { PaymentsTransactionsPage } from "@/components/payments-transactions/payments-transactions-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Subscription & Revenue / Payments & Transactions" />
      <PaymentsTransactionsPage />
    </>
  );
}
