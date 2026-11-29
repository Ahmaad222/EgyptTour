import Link from "next/link";
import { Header } from "@/components/header";
import { GuideRegisterForm } from "@/components/guide-register-form";

export default function GuideRegisterPage() {
  return <>
    <Header/>
    <main className="page-shell page-shell--wide">
      <p className="eyebrow">FOR INDEPENDENT EGYPTIAN GUIDES</p>
      <h1 className="page-title">Your knowledge deserves its own stage.</h1>
      <p className="page-intro">Create your guide account, submit your professional details and build a direct presence on Egypt Tour. Your profile is reviewed before it becomes publicly bookable.</p>
      <div style={{maxWidth:860}}><GuideRegisterForm/></div>
      <p className="auth-foot">Representing a travel company? <Link href="/register/agency">Register an agency instead</Link>.</p>
    </main>
  </>;
}
