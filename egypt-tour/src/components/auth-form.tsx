"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(form)) });
      const result = await response.json();
      if (!response.ok) { setError(result.error || "Please try again."); return; }
      if (mode === "register") { router.push(`/verify?email=${encodeURIComponent(String(form.get("email") || ""))}`); return; }
      router.push("/dashboard"); router.refresh();
    } catch { setError("The request could not reach the server. Please try again."); }
    finally { setBusy(false); }
  }
  return <form className="form-card" onSubmit={submit}>
    {mode === "register" && <label>Full name<input name="name" required minLength={2} autoComplete="name" /></label>}
    <label>Email address<input name="email" type="email" required autoComplete="email" /></label>
    <div className="password-control"><label htmlFor={`auth-password-${mode}`}>Password</label><span className="password-field"><input id={`auth-password-${mode}`} name="password" type={showPassword ? "text" : "password"} required minLength={mode === "register" ? 10 : 1} autoComplete={mode === "register" ? "new-password" : "current-password"} /><button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? "Hide" : "Show"}</button></span></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button button-dark full-button" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"} <span>↗</span></button>
    {mode === "register" && <p className="form-hint">We’ll email you a six-digit verification code. Your account stays locked until it is verified.</p>}
  </form>;
}
