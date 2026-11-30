"use client";

import { useEffect, useState, type FormEvent } from "react";

type GuideOption = { id: string; name: string; agencyId: string | null };
type AgencyOption = { id: string; name: string };

export function GuideInvitationForm() {
  const [guides, setGuides] = useState<GuideOption[]>([]);
  const [agencies, setAgencies] = useState<AgencyOption[]>([]);
  const [guideId, setGuideId] = useState("");
  const [agencyId, setAgencyId] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/guide-invitations")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load guide profiles.");
        if (!active) return;
        setGuides(data.guides || []);
        setAgencies(data.agencies || []);
        const firstGuide = data.guides?.[0];
        setGuideId(firstGuide?.id || "");
        setAgencyId(firstGuide?.agencyId || data.agencies?.[0]?.id || "");
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load invitation options.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function changeGuide(nextGuideId: string) {
    setGuideId(nextGuideId);
    const guide = guides.find((item) => item.id === nextGuideId);
    if (guide?.agencyId) setAgencyId(guide.agencyId);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const response = await fetch("/api/admin/guide-invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guideId, agencyId, email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The invitation could not be sent.");
      setMessage(data.message || "Invitation sent.");
      setEmail("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The invitation could not be sent.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form-card" onSubmit={submit} style={{ maxWidth: 560 }}>
      <p className="page-intro">Invite a guide to link an existing guide profile to their own Egypt Tour account. The invitation is single-use and expires after seven days.</p>
      {loading ? <p className="form-hint">Loading available guide profiles…</p> : guides.length === 0 ? <p className="form-hint">There are no unlinked guide profiles available to invite.</p> : (
        <>
          <label>Guide profile
            <select value={guideId} onChange={(event) => changeGuide(event.target.value)} required>
              {guides.map((guide) => <option key={guide.id} value={guide.id}>{guide.name}</option>)}
            </select>
          </label>
          <label>Agency
            <select value={agencyId} onChange={(event) => setAgencyId(event.target.value)} required>
              {agencies.map((agency) => <option key={agency.id} value={agency.id}>{agency.name}</option>)}
            </select>
          </label>
          <label>Guide email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required placeholder="guide@example.com" /></label>
          <button className="button button-dark full-button" disabled={busy || !guideId || !agencyId}>{busy ? "Sending invitation…" : "Send guide invitation"}<span>↗</span></button>
        </>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="form-hint" role="status">{message}</p>}
    </form>
  );
}
