# HeyLane software payments

Start all three applications from `E:\HeyLane_System`:

```powershell
npm run dev
```

Open the master panel at `http://localhost:5174/software-payments` with an active
super administrator account. **Software payments** contains business purchases
of HeyLane software. **Transactions** contains the businesses' customer sales.
Existing customer sales are not imported as software revenue.

## Configure purchases

1. Open **Subscriptions → Create plan**. Enter the real monthly price and an
   optional yearly price in INR. A missing yearly price disables yearly checkout;
   the application does not invent a yearly price or a discount.
2. Set these server-only values in `apps/api/.env`, then restart the API:

   ```dotenv
   RAZORPAY_KEY_ID=your_account_key_id
   RAZORPAY_KEY_SECRET=your_account_key_secret
   RAZORPAY_WEBHOOK_SECRET=your_webhook_signing_secret
   ```

   Use test credentials for testing. Never put key secrets in Vite variables or
   client source. The same gateway account is currently used by the hotel module.
3. In Razorpay configure a separate webhook URL pointing to your public HTTPS
   API: `https://YOUR_API_HOST/api/v1/subscriptions/razorpay/webhook`.
   Subscribe to `payment.captured`, `payment.failed`, and `refund.processed`.
   Use the signing secret above. Keep the existing hotel webhook if in use.
4. In the business application open **Dashboard → Overview → Software plan &
   payments**. Choose a plan and billing cycle, then pay through checkout.

The server calculates the amount from the plan. It checks the persisted order,
checkout signature, and gateway payment amount/currency/capture status. Only a
verified capture activates or renews the subscription. Signed webhooks recover
payments when the business closes checkout before confirmation. Duplicate
callbacks are serialized per business and do not extend access twice.

Same-plan renewals add a calendar month/year to the current paid-through date.
Changing plans starts a new period immediately; unused previous-plan time is
not prorated or credited. Checkout displays this before payment. Recurring
automatic debits are not enabled; expired unpaid plans become past due instead
of being marked as successfully charged.

## Master panel controls

- Search by business, plan, gateway order/payment ID, or offline reference.
- Filter payment status, paginate, and open full receipts with paid periods and
  audit history. **Subscriptions → View payments** filters to one business.
- Collected, net collected, pending, failed, and refunded totals follow the
  current filters. Amounts are INR. Partial refunds remain captured with their
  refunded amount shown separately.
- **Check with Razorpay** fetches actual order attempts and reconciles captures,
  failures, and processed refunds. It does not issue a charge or refund.
- **Record payment** records money already received by bank transfer, UPI, cash,
  cheque, or another offline method. Choose the business, plan and cycle; supply
  a unique reference and evidence note. The amount must equal the plan price.
  It activates the plan and records the acting administrator. Reusing an identical
  receipt reference does not activate a second period.
- **Export this page** downloads the displayed rows, including payment references.
  It does not silently claim to export every page.

Refund initiation remains in Razorpay. Processed refunds are reconciled into the
ledger. A full refund of the current purchased period removes that period's
access, restoring another unrefunded paid receipt when available. Older refunds
do not overwrite a newer subscription period. Legacy access without a software
payment receipt may require manual support review after a refund.

The current local database started with no active software plans or software
receipts, and gateway credentials were not configured. Create your actual plans
and configure credentials before collecting real online payments. No artificial
revenue or historical receipts are seeded.

## Database deployment and verification

The additive migration creates `software_payments`. It has been applied to the
local database. For another environment, stop the API before Prisma generation
on Windows to release its engine DLL, then run:

```powershell
npm run prisma:generate
npm run prisma:migrate:deploy
npm run typecheck --workspace=@logisaar/api
npm run test --workspace=@logisaar/api -- --runTestsByPath src/modules/billing-core/software-billing.spec.ts
npm --prefix frontend run build
npm --prefix super-admin run build
```

The payment tests cover authorization, signature rejection, server pricing,
uncaptured/failed attempts, duplicate captures, renewal dates, refund replay,
offline receipt idempotency, admin access, and overdue processing. Database QA
uses a rolled-back transaction; browser QA uses isolated mocked payment APIs.
Live gateway collection requires configured credentials and a test-account
checkout/webhook verification.

Gateway integration references: [Razorpay checkout verification](https://github.com/razorpay/markdown-docs/blob/master/payments/payment-gateway/quick-integration/integration-steps.md)
and [webhook HMAC validation](https://github.com/razorpay/razorpay-node/blob/master/documents/paymentVerfication.md).
