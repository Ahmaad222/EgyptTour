import { PaymentReturnClient } from "@/components/payment-return-client";

export default async function CheckoutReturnPage({ searchParams }: { searchParams: Promise<{ provider?: string; session_id?: string; token?: string; paymentId?: string }> }) {
  const params = await searchParams;
  return <PaymentReturnClient provider={params.provider ?? ""} sessionId={params.session_id} token={params.token} paymentId={params.paymentId} />;
}
