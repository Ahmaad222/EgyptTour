import Link from "next/link";
import { Header } from "@/components/header";
import { CustomTripForm } from "@/components/custom-trip-form";
import { getSession } from "@/lib/auth";
export default async function CustomTripPage() {
  const session = await getSession();
  return <><Header /><main className="page-shell"><p className="eyebrow">DESIGN YOUR OWN JOURNEY</p><h1 className="page-title">Build your Egypt itinerary.</h1><p className="page-intro">Choose your destinations day by day. Local partners can review your request and send a tailored quote.</p>{session ? <CustomTripForm /> : <div className="form-card"><p>Log in or create a tourist account to submit your custom trip.</p><Link className="button button-dark" href="/login">Log in to continue</Link></div>}</main></>;
}
