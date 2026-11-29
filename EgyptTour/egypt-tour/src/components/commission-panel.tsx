"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type Rule = {
  id: string;
  name: string;
  serviceType: "TOUR" | "TRANSPORT";
  providerType: "AGENCY" | "INDEPENDENT_GUIDE" | "TRANSPORT_PROVIDER" | null;
  rateBps: number;
  calculationBase: "FINAL_PRICE";
  earningTrigger: "ON_CONFIRMATION" | "ON_COMPLETION";
  isActive: boolean;
  createdAt: string;
};
type Entry = {
  id: string;
  serviceType: "TOUR" | "TRANSPORT";
  providerType: string;
  ruleNameSnapshot: string;
  currency: string;
  grossAmount: string;
  commissionRateBps: number;
  commissionAmount: string;
  providerNetAmount: string;
  earningTrigger: string;
  status: string;
  createdAt: string;
  agency: { id: string; name: string };
  booking: { id: string; tourLabel: string; startDate: string; endDate: string } | null;
  transportBooking: { id: string; startAt: string; endAt: string; offering: { title: string } } | null;
};
type Summary = {
  status: string;
  currency: string;
  _sum: { grossAmount: string | null; commissionAmount: string | null; providerNetAmount: string | null };
  _count: { _all: number };
};

const providerLabels: Record<string, string> = {
  AGENCY: "Agencies",
  INDEPENDENT_GUIDE: "Independent guides",
  TRANSPORT_PROVIDER: "Transport providers",
};

function money(value: string | number | null | undefined, currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(value ?? 0));
}

export function CommissionPanel() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [summary, setSummary] = useState<Summary[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/admin/commissions", { cache: "no-store" });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "Unable to load commission data.");
    setRules(body.rules || []);
    setEntries(body.entries || []);
    setSummary(body.summary || []);
  }, []);

  useEffect(() => {
    let active = true;
    void fetch("/api/admin/commissions", { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Unable to load commission data.");
        if (active) {
          setRules(body.rules || []);
          setEntries(body.entries || []);
          setSummary(body.summary || []);
        }
      })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load commission data."); });
    return () => { active = false; };
  }, []);

  async function createRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/commissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          serviceType: data.get("serviceType"),
          providerType: data.get("providerType") || null,
          ratePercent: Number(data.get("ratePercent")),
          earningTrigger: data.get("earningTrigger"),
          isActive: data.get("isActive") === "on",
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not create commission rule.");
      form.reset();
      setMessage("Commission rule saved. Existing booking snapshots are unchanged.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create commission rule.");
    } finally { setBusy(false); }
  }

  async function updateRule(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/commissions/" + id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          ratePercent: Number(data.get("ratePercent")),
          earningTrigger: data.get("earningTrigger"),
          isActive: data.get("isActive") === "on",
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not update commission rule.");
      setMessage("Commission rule updated. Historical entries retain their original snapshots.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update commission rule.");
    } finally { setBusy(false); }
  }

  const activeRules = rules.filter((rule) => rule.isActive).length;

  return <div className="commission-panel">
    <div className="admin-cms__intro">
      <div>
        <p className="eyebrow">FINANCIAL OPERATIONS · COMMISSION FOUNDATION</p>
        <h1 className="page-title">Commission rules & ledger.</h1>
        <p>Configure provider commission rules and review immutable booking-level snapshots. This module does not collect payments or issue payouts.</p>
      </div>
      <a className="button button-outline" href="/admin">Back to content studio</a>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {message && <p className="message" role="status">{message}</p>}
    <div className="metric-row">
      <div className="metric"><span>Rules</span><strong>{rules.length}</strong></div>
      <div className="metric"><span>Active rules</span><strong>{activeRules}</strong></div>
      <div className="metric"><span>Ledger entries shown</span><strong>{entries.length}</strong></div>
      <div className="metric"><span>Reversal review</span><strong>{entries.filter((entry) => entry.status === "REVERSAL_REQUIRED").length}</strong></div>
    </div>

    <section className="panel">
      <div className="panel-heading-row"><div><p className="eyebrow">RULE CONFIGURATION</p><h2>Create a commission rule</h2></div><span className="table-count">No default rate is enabled</span></div>
      <p className="commission-note">Rates are stored in basis points and snapshotted when a provider confirms a booking. The current calculation base is the final agreed booking price; taxes and separate platform fees are not itemized in the existing booking model.</p>
      <form className="cms-form" onSubmit={createRule}>
        <div className="cms-form-grid">
          <label>Rule name<input name="name" minLength={2} maxLength={80} placeholder="Standard tour commission" required/></label>
          <label>Service type<select name="serviceType" defaultValue="TOUR"><option value="TOUR">Private tours & guide bookings</option><option value="TRANSPORT">Cars & transfers</option></select></label>
          <label>Provider scope<select name="providerType" defaultValue=""><option value="">All provider types</option><option value="AGENCY">Agencies</option><option value="INDEPENDENT_GUIDE">Independent guides</option><option value="TRANSPORT_PROVIDER">Transport providers</option></select></label>
          <label>Commission rate (%)<input name="ratePercent" type="number" min="0.01" max="100" step="0.01" placeholder="e.g. 12.50" required/></label>
          <label>When commission is earned<select name="earningTrigger" defaultValue="ON_COMPLETION"><option value="ON_CONFIRMATION">When provider confirms</option><option value="ON_COMPLETION">After trip completion</option></select></label>
        </div>
        <div className="cms-flags"><label><input name="isActive" type="checkbox"/> Activate immediately</label></div>
        <button className="button button-dark" type="submit" disabled={busy}>{busy ? "Saving…" : "Save commission rule"}</button>
      </form>
    </section>

    <section className="panel">
      <div className="panel-heading-row"><div><p className="eyebrow">ACTIVE & DRAFT POLICIES</p><h2>Commission rules</h2></div><span className="table-count">{rules.length} rules</span></div>
      <div className="commission-rule-list">
        {rules.map((rule) => <details className="commission-rule-card" key={rule.id}>
          <summary>
            <span><strong>{rule.name}</strong><small>{rule.serviceType === "TOUR" ? "Tours & guides" : "Cars & transfers"} · {rule.providerType ? providerLabels[rule.providerType] : "All provider types"}</small></span>
            <span className={rule.isActive ? "status-pill status-pill--approved" : "status-pill"}>{rule.isActive ? "ACTIVE" : "INACTIVE"}</span>
          </summary>
          <form className="cms-form" onSubmit={(event) => updateRule(event, rule.id)}>
            <div className="cms-form-grid">
              <label>Rule name<input name="name" defaultValue={rule.name} required/></label>
              <label>Commission rate (%)<input name="ratePercent" type="number" min="0.01" max="100" step="0.01" defaultValue={(rule.rateBps / 100).toFixed(2)} required/></label>
              <label>When commission is earned<select name="earningTrigger" defaultValue={rule.earningTrigger}><option value="ON_CONFIRMATION">When provider confirms</option><option value="ON_COMPLETION">After trip completion</option></select></label>
            </div>
            <div className="cms-flags"><label><input name="isActive" type="checkbox" defaultChecked={rule.isActive}/> Active</label></div>
            <button className="button button-outline" type="submit" disabled={busy}>Save rule changes</button>
          </form>
        </details>)}
        {!rules.length && <p className="empty-state">No commission rules have been configured. Create one above after approving the commercial terms.</p>}
      </div>
    </section>

    <section className="panel">
      <div className="panel-heading-row"><div><p className="eyebrow">BOOKING-LEVEL FINANCIAL SNAPSHOTS</p><h2>Commission ledger</h2></div><span className="table-count">Latest {entries.length} entries</span></div>
      {summary.length > 0 && <div className="commission-summary-list">{summary.map((item) => <div className="commission-summary-row" key={item.status + item.currency}><strong>{item.status.replaceAll("_", " ")}</strong><span>{item._count._all} entries</span><span>{money(item._sum.commissionAmount, item.currency)} commission</span></div>)}</div>}
      {!entries.length ? <p className="empty-state">No confirmed bookings have generated commission entries yet.</p> :
        <div className="commission-table-wrap"><table className="commission-ledger-table"><thead><tr><th>Booking</th><th>Provider</th><th>Gross</th><th>Rate</th><th>Commission</th><th>Provider net</th><th>Status</th><th>Created</th></tr></thead><tbody>
          {entries.map((entry) => {
            const title = entry.booking?.tourLabel || entry.transportBooking?.offering.title || "Private booking";
            const date = entry.booking?.startDate || entry.transportBooking?.startAt || entry.createdAt;
            return <tr key={entry.id}>
              <td><strong>{title}</strong><small>{entry.serviceType === "TOUR" ? "Tour / guide" : "Transport"} · {entry.ruleNameSnapshot}</small></td>
              <td>{entry.agency.name}<small>{providerLabels[entry.providerType] || entry.providerType}</small></td>
              <td>{money(entry.grossAmount, entry.currency)}</td>
              <td>{(entry.commissionRateBps / 100).toFixed(2)}%</td>
              <td><strong>{money(entry.commissionAmount, entry.currency)}</strong></td>
              <td>{money(entry.providerNetAmount, entry.currency)}</td>
              <td><span className={"status-pill status-pill--" + entry.status.toLowerCase().replaceAll("_", "-")}>{entry.status.replaceAll("_", " ")}</span></td>
              <td>{new Date(date).toLocaleDateString()}</td>
            </tr>;
          })}
        </tbody></table></div>}
    </section>

    <section className="panel">
      <div className="panel-heading-row"><div><p className="eyebrow">FINANCIAL RECONCILIATION</p><h2>Totals by currency & status</h2></div></div>
      {summary.length ? <div className="commission-summary-list">{summary.map((item) => <div className="commission-summary-row" key={"totals-" + item.status + item.currency}><strong>{item.currency} · {item.status.replaceAll("_", " ")}</strong><span>{money(item._sum.grossAmount, item.currency)} gross</span><span>{money(item._sum.commissionAmount, item.currency)} commission</span><span>{money(item._sum.providerNetAmount, item.currency)} provider net</span></div>)}</div> : <p className="empty-state">Financial totals will appear after the first commission entry.</p>}
    </section>
  </div>;
}
