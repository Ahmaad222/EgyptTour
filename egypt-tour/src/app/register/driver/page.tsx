import Link from "next/link";
import { Header } from "@/components/header";
import { DriverRegisterForm } from "@/components/driver-register-form";

export default function DriverRegisterPage() {
  return <>
    <Header/>
    <main className="page-shell page-shell--wide">
      <p className="eyebrow">FOR PROFESSIONAL DRIVERS & TRANSPORT PROVIDERS</p>
      <h1 className="page-title">Put Egypt within easy reach.</h1>
      <p className="page-intro">Create a driver account, list your vehicle and offer private airport, hotel, city and intercity transfers to travellers. Your profile and vehicle are reviewed before your services become public.</p>
      <div style={{maxWidth:900}}><DriverRegisterForm/></div>
      <p className="auth-foot">Are you a licensed local guide? <Link href="/register/guide">Register as an independent guide</Link>.</p>
      <p className="auth-foot">Represent a travel company? <Link href="/register/agency">Register your agency</Link>.</p>
    </main>
  </>;
}
