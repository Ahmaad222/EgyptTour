import Link from "next/link";
import { Header } from "@/components/header";
import { AuthForm } from "@/components/auth-form";

export const instant = false;

export default function AdminLoginPage() {
  return (
    <>
      <Header />
      <main className="auth-wrap">
        <div className="auth-art"><h2>Lead with<br />confidence.</h2></div>
        <section className="auth-content">
          <p className="eyebrow">RESTRICTED ACCESS</p>
          <h1>Administrator sign in</h1>
          <p className="page-intro">For authorised Egypt Tour platform administrators only.</p>
          <AuthForm mode="login" audience="ADMIN" />
          <p className="auth-foot"><Link href="/login">Back to traveller and guide sign in</Link></p>
        </section>
      </main>
    </>
  );
}
