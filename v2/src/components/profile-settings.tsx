"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, type ChangeEvent } from "react";

type Language = { language: string; proficiency: "NATIVE" | "FLUENT" | "ADVANCED" | "INTERMEDIATE" | "BASIC" };
type GuideDocument = { id: string; type: string; fileName: string; createdAt: string };
type GuideProfile = {
  id: string;
  name: string;
  bio: string;
  yearsExperience: number;
  languages: string[];
  cities: string[];
  pricePerDay: string;
  status: string;
  documents: GuideDocument[];
};
type ProfileResponse = {
  user: { id: string; name: string; email: string; phone: string | null; accountType: string; platformRole: string; createdAt: string };
  profile: {
    country?: string | null;
    ageYears?: number | null;
    dateOfBirth?: string | null;
    gender?: string | null;
    maritalStatus?: string | null;
    bio?: string | null;
    interests?: string[];
    favoritePlaces?: string[];
  };
  languages: Language[];
  guide: GuideProfile | null;
  avatarUrl: string | null;
};

type PersonalForm = {
  name: string;
  phone: string;
  country: string;
  ageYears: string;
  dateOfBirth: string;
  gender: string;
  maritalStatus: string;
  bio: string;
  interests: string;
  favoritePlaces: string;
};

const emptyForm: PersonalForm = {
  name: "", phone: "", country: "", ageYears: "", dateOfBirth: "", gender: "", maritalStatus: "", bio: "", interests: "", favoritePlaces: "",
};

const proficiencyOptions: { value: Language["proficiency"]; label: string }[] = [
  { value: "NATIVE", label: "Native" },
  { value: "FLUENT", label: "Fluent" },
  { value: "ADVANCED", label: "Advanced" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "BASIC", label: "Basic" },
];

function splitTags(value: string) {
  return [...new Set(value.split(",").map((item) => item.trim()).filter(Boolean))];
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "ET";
}

export function ProfileSettings() {
  const [data, setData] = useState<ProfileResponse | null>(null);
  const [form, setForm] = useState<PersonalForm>(emptyForm);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [guideForm, setGuideForm] = useState({ name: "", bio: "", yearsExperience: "0", cities: "", pricePerDay: "0" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [newLanguage, setNewLanguage] = useState("");
  const [newProficiency, setNewProficiency] = useState<Language["proficiency"]>("FLUENT");

  const completion = useMemo(() => {
    if (!data) return 0;
    const checks = [Boolean(form.name.trim()), Boolean(form.country.trim()), Boolean(form.ageYears || form.dateOfBirth), Boolean(form.gender), Boolean(form.bio.trim()), Boolean(form.interests.trim()), languages.length > 0, Boolean(data.avatarUrl)];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [data, form, languages]);

  function applyProfilePayload(payload: ProfileResponse) {
    setData(payload);
    setForm({
      name: payload.user.name || "",
      phone: payload.user.phone || "",
      country: payload.profile.country || "",
      ageYears: payload.profile.ageYears == null ? "" : String(payload.profile.ageYears),
      dateOfBirth: payload.profile.dateOfBirth ? payload.profile.dateOfBirth.slice(0, 10) : "",
      gender: payload.profile.gender || "",
      maritalStatus: payload.profile.maritalStatus || "",
      bio: payload.profile.bio || "",
      interests: (payload.profile.interests || []).join(", "),
      favoritePlaces: (payload.profile.favoritePlaces || []).join(", "),
    });
    setLanguages(payload.languages || []);
    if (payload.guide) {
      setGuideForm({
        name: payload.guide.name || "",
        bio: payload.guide.bio || "",
        yearsExperience: String(payload.guide.yearsExperience ?? 0),
        cities: (payload.guide.cities || []).join(", "),
        pricePerDay: String(payload.guide.pricePerDay ?? 0),
      });
    }
  }

  async function fetchProfilePayload(): Promise<ProfileResponse> {
    const response = await fetch("/api/profile", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to load your profile.");
    return result as ProfileResponse;
  }

  async function load() {
    setError("");
    try {
      applyProfilePayload(await fetchProfilePayload());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load your profile.");
    }
  }

  useEffect(() => {
    let active = true;
    fetchProfilePayload()
      .then((payload) => { if (active) applyProfilePayload(payload); })
      .catch((e) => { if (active) setError(e instanceof Error ? e.message : "Unable to load your profile."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function updateField<K extends keyof PersonalForm>(key: K, value: PersonalForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          phone: form.phone || null,
          country: form.country || null,
          ageYears: form.ageYears ? Number(form.ageYears) : null,
          dateOfBirth: form.dateOfBirth || null,
          gender: form.gender || null,
          maritalStatus: form.maritalStatus || null,
          interests: splitTags(form.interests),
          favoritePlaces: splitTags(form.favoritePlaces),
          languages,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save your profile.");
      setMessage(result.message || "Profile saved.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  }

  async function saveGuideProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/guide/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: guideForm.name,
          bio: guideForm.bio,
          yearsExperience: Number(guideForm.yearsExperience),
          cities: splitTags(guideForm.cities),
          pricePerDay: Number(guideForm.pricePerDay),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save guide details.");
      setMessage(result.message || "Guide profile saved.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save guide details.");
    } finally {
      setSaving(false);
    }
  }

  async function uploadAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    setError("");
    setMessage("");
    try {
      const body = new FormData();
      body.append("avatar", file);
      const response = await fetch("/api/profile/avatar", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to upload this image.");
      setMessage(result.message || "Profile photo updated.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to upload this image.");
    } finally {
      setUploading(false);
    }
  }

  async function uploadCv(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    setError("");
    setMessage("");
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/guide/me/documents", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to upload your CV.");
      setMessage(result.message || "CV uploaded.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to upload your CV.");
    } finally {
      setUploading(false);
    }
  }

  function addLanguage() {
    const language = newLanguage.trim();
    if (!language || languages.some((item) => item.language.toLowerCase() === language.toLowerCase())) return;
    setLanguages((current) => [...current, { language, proficiency: newProficiency }]);
    setNewLanguage("");
  }

  async function removeAvatar() {
    setUploading(true);
    try {
      const response = await fetch("/api/profile/avatar", { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to remove the photo.");
      setMessage(result.message || "Profile photo removed.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to remove the photo.");
    } finally {
      setUploading(false);
    }
  }

  if (loading) return <div className="profile-loading"><span className="loading-dot" /> Loading your profile…</div>;
  if (!data) return <section className="profile-card"><p className="form-error">{error || "Your profile could not be loaded."}</p><button className="modern-button modern-button--primary" onClick={() => void load()}>Try again</button></section>;

  const isGuide = data.user.accountType === "GUIDE";
  const accountLabel = data.user.platformRole === "SUPER_ADMIN" ? "Platform administrator" : isGuide ? "Tour guide" : data.user.accountType === "AGENCY" ? "Agency account" : "Tourist";

  return (
    <div className="profile-workspace">
      <div className="profile-page-heading">
        <div><p className="workspace-eyebrow">ACCOUNT SETTINGS</p><h1>My profile</h1><p>Keep your details current so EgyptTour can make every journey feel more personal.</p></div>
        <span className="workspace-role-pill">{accountLabel}</span>
      </div>

      {error && <div className="workspace-alert workspace-alert--error" role="alert">{error}</div>}
      {message && <div className="workspace-alert workspace-alert--success" role="status">{message}</div>}

      <div className="profile-grid">
        <aside className="profile-aside">
          <section className="profile-card profile-card--identity">
            <div className="profile-avatar">
              {data.avatarUrl ? <Image src={data.avatarUrl} alt="Your profile" width={112} height={112} unoptimized /> : <span>{initials(data.user.name)}</span>}
            </div>
            <h2>{data.user.name}</h2>
            <p>{data.user.email}</p>
            <span className="workspace-role-pill">{accountLabel}</span>
            <label className="modern-button modern-button--secondary profile-upload-button">
              {uploading ? "Uploading…" : "Change photo"}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadAvatar} disabled={uploading} />
            </label>
            <small>JPG, PNG or WebP · up to 3 MB</small>
            {data.avatarUrl && <button type="button" className="profile-remove-button" onClick={() => void removeAvatar()} disabled={uploading}>Remove photo</button>}
            <div className="profile-completion"><div className="profile-completion__label"><span>Profile completeness</span><strong>{completion}%</strong></div><div className="profile-progress"><span style={{ width: completion + "%" }} /></div></div>
          </section>
          <section className="profile-card profile-card--help">
            <span className="profile-help-icon">?</span>
            <h3>Why complete your profile?</h3>
            <p>Your interests and preferred languages help us recommend better places, guides and experiences.</p>
          </section>
        </aside>

        <div className="profile-sections">
          <form className="profile-card profile-form" onSubmit={saveProfile}>
            <div className="profile-section-heading"><div><p className="workspace-eyebrow">PERSONAL INFORMATION</p><h2>About you</h2></div><span className="profile-section-number">01</span></div>
            <div className="profile-fields">
              <label>Full name<input value={form.name} onChange={(e) => updateField("name", e.target.value)} required minLength={2} maxLength={100} /></label>
              <label>Email address<input value={data.user.email} readOnly disabled /><small>Email address is managed by your sign-in account.</small></label>
              <label>Phone number<input value={form.phone} onChange={(e) => updateField("phone", e.target.value)} placeholder="+20 ..." /></label>
              <label>Country<input value={form.country} onChange={(e) => updateField("country", e.target.value)} placeholder="Your country of residence" /></label>
              <label>Age<input type="number" min={13} max={120} value={form.ageYears} onChange={(e) => updateField("ageYears", e.target.value)} placeholder="Your age" /></label>
              <label>Date of birth<input type="date" value={form.dateOfBirth} onChange={(e) => updateField("dateOfBirth", e.target.value)} /></label>
              <label>Gender<select value={form.gender} onChange={(e) => updateField("gender", e.target.value)}><option value="">Prefer not to say</option><option value="FEMALE">Female</option><option value="MALE">Male</option><option value="NON_BINARY">Non-binary</option><option value="PREFER_NOT_TO_SAY">Prefer not to say</option></select></label>
              <label>Marital status<select value={form.maritalStatus} onChange={(e) => updateField("maritalStatus", e.target.value)}><option value="">Choose if you wish</option><option value="SINGLE">Single</option><option value="MARRIED">Married</option><option value="DIVORCED">Divorced</option><option value="WIDOWED">Widowed</option><option value="PREFER_NOT_TO_SAY">Prefer not to say</option></select></label>
              <label className="profile-field--wide">Short introduction<textarea rows={4} value={form.bio} onChange={(e) => updateField("bio", e.target.value)} maxLength={600} placeholder="Tell us a little about yourself…" /></label>
            </div>
            <div className="profile-section-heading profile-section-heading--sub"><div><p className="workspace-eyebrow">YOUR TRAVEL STYLE</p><h3>Interests and favourites</h3></div><span className="profile-section-number">02</span></div>
            <div className="profile-fields">
              <label className="profile-field--wide">Interests<input value={form.interests} onChange={(e) => updateField("interests", e.target.value)} placeholder="History, food, photography, architecture…" /><small>Separate interests with commas.</small></label>
              <label className="profile-field--wide">Favourite places<input value={form.favoritePlaces} onChange={(e) => updateField("favoritePlaces", e.target.value)} placeholder="Giza Pyramids, Luxor Temple, Abu Simbel…" /><small>Separate places with commas.</small></label>
            </div>
            <div className="profile-section-heading profile-section-heading--sub"><div><p className="workspace-eyebrow">LANGUAGES</p><h3>Languages you speak</h3></div><span className="profile-section-number">03</span></div>
            <div className="profile-language-list">
              {languages.length ? languages.map((item) => <div className="profile-language-row" key={item.language}><strong>{item.language}</strong><span>{proficiencyOptions.find((option) => option.value === item.proficiency)?.label}</span><button type="button" aria-label={"Remove " + item.language} onClick={() => setLanguages((current) => current.filter((language) => language.language !== item.language))}>×</button></div>) : <p className="profile-empty-note">Add the languages you speak and your proficiency level.</p>}
            </div>
            <div className="profile-language-add">
              <input value={newLanguage} onChange={(e) => setNewLanguage(e.target.value)} placeholder="Language name" aria-label="Language name" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLanguage(); } }} />
              <select value={newProficiency} onChange={(e) => setNewProficiency(e.target.value as Language["proficiency"])} aria-label="Language proficiency">{proficiencyOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
              <button type="button" className="modern-button modern-button--secondary" onClick={addLanguage}>Add language</button>
            </div>
            <div className="profile-form-footer"><span>Changes are saved securely to your EgyptTour account.</span><button className="modern-button modern-button--primary" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button></div>
          </form>

          {isGuide && data.guide && <form className="profile-card profile-form" onSubmit={saveGuideProfile}>
            <div className="profile-section-heading"><div><p className="workspace-eyebrow">PUBLIC GUIDE PROFILE</p><h2>Your professional details</h2><p className="profile-section-description">These details help travellers and our review team understand your experience.</p></div><span className={"guide-status guide-status--" + data.guide.status.toLowerCase()}>{data.guide.status}</span></div>
            <div className="profile-fields">
              <label>Display name<input value={guideForm.name} onChange={(e) => setGuideForm((current) => ({ ...current, name: e.target.value }))} required /></label>
              <label>Years of experience<input type="number" min="0" max="60" value={guideForm.yearsExperience} onChange={(e) => setGuideForm((current) => ({ ...current, yearsExperience: e.target.value }))} required /></label>
              <label className="profile-field--wide">Professional biography<textarea rows={5} minLength={40} maxLength={1200} value={guideForm.bio} onChange={(e) => setGuideForm((current) => ({ ...current, bio: e.target.value }))} placeholder="Describe your guiding experience, specialities and the experiences you offer…" required /></label>
              <label className="profile-field--wide">Areas you work in<input value={guideForm.cities} onChange={(e) => setGuideForm((current) => ({ ...current, cities: e.target.value }))} placeholder="Cairo & Giza, Luxor, Aswan…" /><small>Separate cities and regions with commas.</small></label>
              <label>Indicative day rate (USD)<input type="number" min="0" max="100000" step="0.01" value={guideForm.pricePerDay} onChange={(e) => setGuideForm((current) => ({ ...current, pricePerDay: e.target.value }))} required /></label>
            </div>
            <div className="profile-form-footer"><span>Editing your details does not automatically approve your guide account.</span><button className="modern-button modern-button--primary" disabled={saving}>{saving ? "Saving…" : "Save guide details"}</button></div>
            <div className="guide-documents">
              <div><h3>Curriculum Vitae</h3><p>Upload a PDF CV for the platform review team.</p></div>
              <label className="modern-button modern-button--secondary">{uploading ? "Uploading…" : "Upload CV"}<input type="file" accept="application/pdf,.pdf" onChange={uploadCv} disabled={uploading} /></label>
              <div className="guide-document-list">{data.guide.documents.length ? data.guide.documents.map((doc) => <a key={doc.id} href={"/api/documents/" + doc.id}><span>PDF</span><strong>{doc.fileName}</strong><small>{new Date(doc.createdAt).toLocaleDateString()}</small></a>) : <p className="profile-empty-note">No CV uploaded yet.</p>}</div>
            </div>
          </form>}
        </div>
      </div>
    </div>
  );
}
