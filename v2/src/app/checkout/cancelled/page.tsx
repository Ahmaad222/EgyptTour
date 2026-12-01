import { PaymentCancelClient } from "@/components/payment-cancel-client";

export default async function CheckoutCancelledPage({ searchParams }: { searchParams: Promise<{ paymentId?: string }> }) {
  const { paymentId } = await searchParams;
  return <PaymentCancelClient paymentId={paymentId} />;
}
