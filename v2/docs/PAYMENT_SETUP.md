# EgyptTour payment setup

## Before enabling live checkout
1. Confirm the EgyptTour legal entity and settlement bank account are accepted by the payment providers.
2. Use Kashier's test merchant credentials and PayPal Sandbox credentials first.
3. Apply the three Preview migrations in the handoff document and regenerate Prisma Client.
4. Add the environment variables in Vercel **Preview** (not in source control):
   - `APP_URL=https://<your-preview-domain>`
   - `KASHIER_MODE=test`
   - `KASHIER_MERCHANT_ID`
   - `KASHIER_API_KEY`
   - `KASHIER_SECRET_KEY`
   - `KASHIER_WEBHOOK_URL=https://<your-preview-domain>/api/webhooks/kashier`
   - `PAYPAL_ENV=sandbox`
   - `PAYPAL_CLIENT_ID`
   - `PAYPAL_CLIENT_SECRET`
   - `PAYPAL_WEBHOOK_ID`
5. Configure the PayPal Sandbox webhook URL as `https://<your-preview-domain>/api/webhooks/paypal` and subscribe to:
   - `PAYMENT.CAPTURE.COMPLETED`
   - `PAYMENT.CAPTURE.REFUNDED`
6. Run a low-value test booking through agency confirmation, Kashier card checkout, PayPal checkout, cancellation, full refund and partial refund. Check the payment and commission ledgers.
7. After merchant onboarding and test sign-off, configure the Production values separately. Set `KASHIER_MODE=live`, `PAYPAL_ENV=live`, and register the Production webhook URLs.

## Business rules in the application
- A traveller can pay only after the agency confirms availability and sets the final price.
- EgyptTour's default commission is 5% of the final gross booking price. It is allocated across the tour/guide and optional transport segments.
- Default commission entries become earned when payment succeeds (`ON_PAYMENT`).
- The platform commission is deducted from the provider share. Kashier/PayPal processing fees are separate and are not calculated in the provider-share figure.
- A full provider-confirmed refund marks the payment refunded, reverses the commission ledger and cancels a still-confirmed booking. Partial refunds are flagged for support review.
- The app does not store card numbers or CVV; customers complete payment on provider-hosted checkout pages.
- Agency payouts are not automated.

## Important
Never paste merchant secrets into chat or commit them to Git. Store them only in the correct Vercel environment. Preview and Production credentials must remain separate.
