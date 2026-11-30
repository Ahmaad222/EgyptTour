"use client";

import { useState, type FormEvent } from "react";

export function AccountSecuritySettings({ currentEmail }: { currentEmail: string }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [emailError, setEmailError] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError("");
    setPasswordMessage("");
    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }
    setPasswordBusy(true);
    try {
      const response = await fetch("/api/auth/password-change", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your password could not be changed.");
      setPasswordMessage(result.message || "Password updated.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (cause) {
      setPasswordError(cause instanceof Error ? cause.message : "Your password could not be changed.");
    } finally {
      setPasswordBusy(false);
    }
  }

  async function requestEmailChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmailError("");
    setEmailMessage("");
    setEmailBusy(true);
    try {
      const response = await fetch("/api/auth/email-change", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newEmail }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "A confirmation email could not be sent.");
      setEmailMessage(result.message || "Check your new email address for a confirmation link.");
      setNewEmail("");
    } catch (cause) {
      setEmailError(cause instanceof Error ? cause.message : "A confirmation email could not be sent.");
    } finally {
      setEmailBusy(false);
    }
  }

  return (
    <section className="account-security-settings">
      <div className="profile-section-heading">
        <p className="eyebrow">ACCOUNT SECURITY</p>
        <h2>Password and email</h2>
        <p className="page-intro">Manage your sign-in details. Changing your password signs out other active sessions.</p>
      </div>
      <div className="account-security-grid">
        <form className="form-card" onSubmit={changePassword}>
          <h3>Change password</h3>
          <label>Current password<input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" required /></label>
          <label>New password<input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" minLength={10} maxLength={100} required /></label>
          <label>Confirm new password<input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" minLength={10} maxLength={100} required /></label>
          {passwordError && <p className="form-error" role="alert">{passwordError}</p>}
          {passwordMessage && <p className="form-hint" role="status">{passwordMessage}</p>}
          <button className="button button-dark full-button" disabled={passwordBusy}>{passwordBusy ? "Updating password…" : "Update password"}<span>↗</span></button>
        </form>
        <form className="form-card" onSubmit={requestEmailChange}>
          <h3>Change email address</h3>
          <label>Current email<input type="email" value={currentEmail} readOnly /></label>
          <label>New email address<input type="email" value={newEmail} onChange={(event) => setNewEmail(event.target.value)} autoComplete="email" required /></label>
          {emailError && <p className="form-error" role="alert">{emailError}</p>}
          {emailMessage && <p className="form-hint" role="status">{emailMessage}</p>}
          <button className="button button-dark full-button" disabled={emailBusy || !newEmail.trim()}>{emailBusy ? "Sending confirmation…" : "Send confirmation link"}<span>↗</span></button>
          <p className="form-hint">Your current address stays active until you confirm the link sent to the new address.</p>
        </form>
      </div>
    </section>
  );
}
