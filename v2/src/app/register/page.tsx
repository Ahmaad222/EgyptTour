import Link from "next/link";
import { Header } from "@/components/header";
import { AuthForm } from "@/components/auth-form";

export default function RegisterPage() {
  return (
    <>
      <Header />
      <main className="auth-wrap">
        <div className="auth-art"><h2>Come curious.<br />Leave connected.</h2></div>
        <section className="auth-content">
          <p className="eyebrow">START YOUR JOURNEY</p>
          <h1>Create account</h1>
          <p className="page-intro">Join as a traveller or an independent tour guide. Agencies can <Link href="/register/agency">register their business here</Link>.</p>
          <AuthForm mode="register" />
          <p className="auth-foot">Already have an account? <Link href="/login">Log in</Link></p>
          <p className="auth-foot">Administrator access is provisioned privately by the platform owner.</p>
        </section>
      </main>
    </>
  );
}
