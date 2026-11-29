import Link from "next/link";
import { Header } from "@/components/header";
import { AuthForm } from "@/components/auth-form";
export default function LoginPage() { return <><Header/><main className="auth-wrap"><div className="auth-art"><h2>Find your way<br/>to wonder.</h2></div><section className="auth-content"><p className="eyebrow">WELCOME BACK</p><h1>Log in</h1><p className="page-intro">Your next story is waiting.</p><AuthForm mode="login"/><p className="auth-foot">New to Egypt Tour? <Link href="/register">Create an account</Link></p><p className="auth-foot"><Link href="/forgot-password">Forgot your password?</Link></p></section></main></>; }
