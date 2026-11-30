"use client";

import { useEffect, useState } from "react";

export function FavoriteButton({ guideId, canLoadStatus = true }: { guideId: string; canLoadStatus?: boolean }) {
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!canLoadStatus) return;
    let current = true;
    void fetch("/api/favorites").then((response) => response.json()).then((data) => {
      if (current) setActive((data.favorites || []).some((favorite: { guideId: string }) => favorite.guideId === guideId));
    }).catch(() => undefined);
    return () => { current = false; };
  }, [canLoadStatus, guideId]);

  async function toggle() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/favorites", { method: active ? "DELETE" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ guideId }) });
      const data = await response.json();
      if (!response.ok) { setMessage(data.error || "Log in to save guides to your favourites."); return; }
      setActive(!active);
      setMessage(active ? "Removed from your saved guides." : "Added to your saved guides.");
    } catch {
      setMessage("Your saved guides could not be updated. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <div><button className="button button-outline favorite-button" type="button" aria-pressed={active} disabled={busy} onClick={toggle}><span aria-hidden="true">{active ? "♥" : "♡"}</span>{active ? "Saved guide" : "Save this guide"}</button>{message && <p className="form-hint" role="status" aria-live="polite">{message}</p>}</div>;
}
