# Super Admin account recovery runbook

- Never store a plaintext administrator password in source control, seed files or documentation.
- Use the application's `/forgot-password` flow to request a single-use reset link for the existing administrator account.
- Reset links expire after one hour and are invalidated after use. A successful reset revokes existing sessions.
- Transactional email requires `RESEND_API_KEY`, a verified `EMAIL_FROM` sender and the correct `APP_URL` in the target Vercel environment.
- Preview and Production email configuration must be checked separately. Do not assume that local email previews are delivered to a real mailbox.
- Do not commit reset tokens, database URLs, API keys or other environment secrets.
