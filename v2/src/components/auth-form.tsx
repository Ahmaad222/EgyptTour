"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type PublicAccountType = "TOURIST" | "GUIDE";
type AuthFormProps = { mode: "login" | "register"; audience?: "ADMIN" };
type TouristDetails = { ageYears: string; country: string; gender: string; maritalStatus: string };

const interests = [
  "Ancient history", "Archaeology", "Museums", "Culture & heritage", "Local food",
  "Street markets", "Architecture", "Photography", "Desert adventures", "Nile cruises",
  "Beaches", "Snorkelling", "Scuba diving", "Nature & wildlife", "Family activities",
  "Art & crafts", "Shopping", "Wellness", "Luxury travel", "Religious heritage",
] as const;

export function AuthForm({ mode, audience }: AuthFormProps) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [accountType, setAccountType] = useState<PublicAccountType>("TOURIST");
  const [step, setStep] = useState<1 | 2>(1);
  const [touristDetails, setTouristDetails] = useState<TouristDetails>({
    ageYears: "", country: "", gender: "", maritalStatus: "",
  });
  const router = useRouter();

  const isTouristRegistration = mode === "register" && accountType === "TOURIST";
  const showTouristDemographics = isTouristRegistration && step === 1;
  const showInterests = isTouristRegistration && step === 2;

  function updateTouristDetail(field: keyof TouristDetails, value: string) {
    setTouristDetails((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (isTouristRegistration && step === 1) {
      setStep(2);
      return;
    }

    const formData = new FormData(event.currentTarget);
    const selectedInterests = formData.getAll("interests").map(String);
    if (isTouristRegistration && selectedInterests.length === 0) {
      setError("Choose at least one interest to personalise your travel recommendations.");
      return;
    }

    setBusy(true);
    const body: Record<string, unknown> = Object.fromEntries(formData.entries());
    if (mode === "register") {
      body.accountType = accountType;
      if (accountType === "TOURIST") {
        body.ageYears = Number(touristDetails.ageYears);
        body.country = touristDetails.country;
        body.gender = touristDetails.gender;
        body.maritalStatus = touristDetails.maritalStatus;
        body.interests = selectedInterests;
      }
    }
    if (audience) body.audience = audience;

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.requiresAdminVerification) {
          router.push(`/admin/verify?email=${encodeURIComponent(String(result.user?.email || formData.get("email") || ""))}`);
          return;
        }
        if (result.requiresEmailVerification) {
          router.push(`/verify?email=${encodeURIComponent(String(result.user?.email || formData.get("email") || ""))}`);
          return;
        }
        setError(result.error || "Please try again.");
        return;
      }
      if (result.requiresAdminVerification) {
        router.push(`/admin/verify?email=${encodeURIComponent(String(result.user?.email || formData.get("email") || ""))}`);
      } else if (result.requiresEmailVerification) {
        router.push(`/verify?email=${encodeURIComponent(String(result.user?.email || formData.get("email") || ""))}`);
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch {
      setError("The request could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form-card" onSubmit={submit}>
      {mode === "register" && (
        <>
          <label>Full name<input name="name" required minLength={2} autoComplete="name" placeholder="Your full name" /></label>
          <fieldset className="account-type-picker" disabled={step === 2}>
            <legend>How would you like to join?</legend>
            <label className="account-type-option">
              <input type="radio" name="accountTypeChoice" value="TOURIST" checked={accountType === "TOURIST"} onChange={() => setAccountType("TOURIST")} />
              <span className="account-type-option__icon" aria-hidden="true">✦</span>
              <span><strong>I&apos;m a traveller</strong><small>Discover Egypt and plan memorable journeys.</small></span>
            </label>
            <label className="account-type-option">
              <input type="radio" name="accountTypeChoice" value="GUIDE" checked={accountType === "GUIDE"} onChange={() => setAccountType("GUIDE")} />
              <span className="account-type-option__icon" aria-hidden="true">⌖</span>
              <span><strong>I&apos;m a tour guide</strong><small>Build your professional profile and manage your guiding work.</small></span>
            </label>
          </fieldset>

          {isTouristRegistration && (
            <div className="auth-demographics" hidden={!showTouristDemographics}>
              <p className="form-hint">A few details help us recommend experiences that match your travel style.</p>
              <label>Age<input name="ageYears" type="number" min={13} max={120} required={showTouristDemographics} disabled={!showTouristDemographics} inputMode="numeric" placeholder="Your age" value={touristDetails.ageYears} onChange={(event) => updateTouristDetail("ageYears", event.target.value)} /></label>
              <label>Country<input name="country" required={showTouristDemographics} disabled={!showTouristDemographics} minLength={2} maxLength={80} autoComplete="country-name" placeholder="Country of residence" value={touristDetails.country} onChange={(event) => updateTouristDetail("country", event.target.value)} /></label>
              <label>Gender
                <select name="gender" required={showTouristDemographics} disabled={!showTouristDemographics} value={touristDetails.gender} onChange={(event) => updateTouristDetail("gender", event.target.value)}>
                  <option value="" disabled>Select an option</option>
                  <option value="FEMALE">Female</option>
                  <option value="MALE">Male</option>
                  <option value="NON_BINARY">Non-binary</option>
                  <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                </select>
              </label>
              <label>Marital status
                <select name="maritalStatus" required={showTouristDemographics} disabled={!showTouristDemographics} value={touristDetails.maritalStatus} onChange={(event) => updateTouristDetail("maritalStatus", event.target.value)}>
                  <option value="" disabled>Select an option</option>
                  <option value="SINGLE">Single</option>
                  <option value="MARRIED">Married</option>
                  <option value="DIVORCED">Divorced</option>
                  <option value="WIDOWED">Widowed</option>
                  <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                </select>
              </label>
            </div>
          )}
          <label>Email address<input name="email" type="email" required autoComplete="email" /></label>
          <div className="password-control">
            <label htmlFor={`auth-password-${mode}`}>Password</label>
            <span className="password-field">
              <input id={`auth-password-${mode}`} name="password" type={showPassword ? "text" : "password"} required minLength={mode === "register" ? 10 : 1} autoComplete={mode === "register" ? "new-password" : "current-password"} />
              <button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? "Hide" : "Show"}</button>
            </span>
          </div>
        </>
      )}

      {mode === "login" && (
        <>
          <label>Email address<input name="email" type="email" required autoComplete="email" /></label>
          <div className="password-control">
            <label htmlFor={`auth-password-${mode}`}>Password</label>
            <span className="password-field">
              <input id={`auth-password-${mode}`} name="password" type={showPassword ? "text" : "password"} required autoComplete="current-password" />
              <button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? "Hide" : "Show"}</button>
            </span>
          </div>
        </>
      )}

      {showInterests && (
        <section className="auth-interest-step" aria-labelledby="interest-step-title">
          <p className="eyebrow">YOUR TRAVEL STYLE · STEP 2 OF 2</p>
          <h2 id="interest-step-title">What are you interested in?</h2>
          <p className="form-hint">Choose as many as you like. We&apos;ll use these to personalise destination and guide recommendations.</p>
          <div className="auth-interest-grid">
            {interests.map((interest) => (
              <label className="auth-interest-option" key={interest}>
                <input type="checkbox" name="interests" value={interest} />
                <span>{interest}</span>
              </label>
            ))}
          </div>
        </section>
      )}

      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="auth-form-actions">
        {showInterests && <button type="button" className="button button-outline" onClick={() => setStep(1)} disabled={busy}>Back</button>}
        <button className="button button-dark full-button" disabled={busy}>
          {busy ? "Please wait…" : showInterests ? "Create account" : isTouristRegistration ? "Continue" : mode === "login" ? (audience === "ADMIN" ? "Administrator sign in" : "Log in") : "Create guide account"}
          <span>↗</span>
        </button>
      </div>
      {audience === "ADMIN" && <p className="form-hint">Administrator accounts are created by the platform owner. Public registration cannot grant admin access.</p>}
    </form>
  );
}
