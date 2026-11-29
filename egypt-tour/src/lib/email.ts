import { readFile, writeFile } from "node:fs/promises";
import { localPreviewOrigin } from "@/lib/security";

type MailInput = { to: string; subject: string; html: string; text: string };
type E2EEmailPreview = { kind: "Verify" | "Password reset"; email: string; code: string };

let previewWriteQueue: Promise<void> = Promise.resolve();

async function recordE2EEmailPreview(input: MailInput) {
  if (
    process.env.E2E_ALLOW_LOCAL_EMAIL_PREVIEW !== "true"
    || !process.env.E2E_EMAIL_PREVIEW_FILE
    || !process.env.DATABASE_URL_TEST
    || localPreviewOrigin() !== "http://localhost:3100"
  ) return false;

  const code = input.text.match(/[0-9]{6}/)?.[0];
  if (!code) throw new Error("The isolated E2E email did not contain a six-digit code.");
  const kind = input.subject.toLowerCase().includes("reset") ? "Password reset" : "Verify";
  const file = process.env.E2E_EMAIL_PREVIEW_FILE;

  previewWriteQueue = previewWriteQueue.then(async () => {
    const entries = JSON.parse(await readFile(file, "utf8")) as E2EEmailPreview[];
    entries.push({ kind, email: input.to, code });
    await writeFile(file, JSON.stringify(entries), { mode: 0o600 });
  });
  await previewWriteQueue;
  return true;
}

function base64Url(value: string) {
  return Buffer.from(value, "utf8").toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function safeHeader(value: string) {
  return value.replace(/[\r\n]/g, " ").replace(/[\x00-\x1f\x7f]/g, "");
}

async function sendWithGmail(input: MailInput) {
  const clientId = process.env.GMAIL_CLIENT_ID;
  const clientSecret = process.env.GMAIL_CLIENT_SECRET;
  const refreshToken = process.env.GMAIL_REFRESH_TOKEN;
  const from = process.env.GMAIL_FROM_EMAIL;
  if (!clientId || !clientSecret || !refreshToken || !from) {
    throw new Error("Gmail API is not configured. Set GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN and GMAIL_FROM_EMAIL.");
  }

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: "refresh_token" }),
    cache: "no-store",
  });
  if (!tokenResponse.ok) throw new Error("Could not authenticate with Gmail API.");
  const tokenData = await tokenResponse.json() as { access_token?: string };
  if (!tokenData.access_token) throw new Error("Gmail API did not return an access token.");

  const boundary = "egypt-tour-" + crypto.randomUUID();
  const mime = [
    "To: " + safeHeader(input.to),
    "From: " + safeHeader(from),
    "Subject: =?UTF-8?B?" + Buffer.from(safeHeader(input.subject)).toString("base64") + "?=",
    "MIME-Version: 1.0",
    'Content-Type: multipart/alternative; boundary="' + boundary + '"',
    "",
    "--" + boundary,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(input.text, "utf8").toString("base64"),
    "--" + boundary,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(input.html, "utf8").toString("base64"),
    "--" + boundary + "--",
    "",
  ].join("\r\n");

  const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { Authorization: "Bearer " + tokenData.access_token, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: base64Url(mime) }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Gmail could not deliver the email. Check the sender account and Gmail API quota.");
}

export async function sendTransactionalEmail(input: MailInput) {
  const gmailConfigured = Boolean(process.env.GMAIL_CLIENT_ID && process.env.GMAIL_CLIENT_SECRET && process.env.GMAIL_REFRESH_TOKEN && process.env.GMAIL_FROM_EMAIL);
  if (gmailConfigured) {
    await sendWithGmail(input);
    return;
  }

  // Resend remains optional for deployments that already configured it.
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (key && from) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [input.to], subject: input.subject, html: input.html, text: input.text }),
      cache: "no-store",
    });
    if (!response.ok) throw new Error("Email delivery failed. Please try again later.");
    return;
  }
  if (await recordE2EEmailPreview(input)) return;
  if (process.env.NODE_ENV === "production") throw new Error("Email delivery is not configured. Contact the site administrator.");
  console.info("[local email preview] To: " + input.to + "\nSubject: " + input.subject + "\n" + input.text);
}

export function emailCodeMessage(code: string, purpose: "verify" | "reset") {
  const action = purpose === "verify" ? "verify your Egypt Tour account" : "reset your Egypt Tour password";
  return {
    subject: purpose === "verify" ? "Your Egypt Tour verification code" : "Your Egypt Tour password reset code",
    text: "Use this code to " + action + ": " + code + ". It expires in 10 minutes. If you did not request this, you can ignore this email.",
    html: '<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#202020"><h1>Egypt Tour</h1><p>Use this code to ' + action + ':</p><p style="font-size:32px;font-weight:700;letter-spacing:8px">' + code + '</p><p>This code expires in 10 minutes. If you did not request this, ignore this email.</p></div>',
  };
}
