# Required Credentials & Environment Configuration Checklist

This checklist audits the real credentials needed for external providers, their sensitivity, and setup guidelines.

| Provider / Feature | Purpose | Classification | Environment Variable | Where Loaded | Status | Acquisition / Setup Steps |
|---|---|---|---|---|---|---|
| **JWT Secrets** | User access token & refresh token signing | Secret (Server) | `JWT_SECRET`, `JWT_REFRESH_SECRET` | `apps/api/.env` | Configured | Cryptographically secure keys generated in development. |
| **Database** | PostgreSQL primary transactional database | Secret (Server) | `DATABASE_URL` | `apps/api/.env` | Configured | Active local PostgreSQL connection string. |
| **Razorpay / UPI** | Customer online payments & billing checkout | Secret / Public | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | `apps/api/.env`, `frontend/.env` | Sandbox / Mock Ready | Obtain from Razorpay dashboard under Settings -> API Keys. |
| **SMS Gateway (Fast2SMS / Twilio)** | OTP phone verification for login/registration | Secret (Server) | `SMS_PROVIDER_API_KEY` | `apps/api/.env` | Optional / Mock Fallback | Development automatically logs OTP to console/logger if missing. |
| **Email (SendGrid / SMTP)** | Password resets & email verifications | Secret (Server) | `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` | `apps/api/.env` | Configured | Credentials provided for development mail server. |
| **Firebase / Push Notifications** | Mobile customer push notifications | Secret / Service Account | `FIREBASE_CREDENTIALS_JSON` | `apps/api/.env` | Optional | Download `google-services.json` from Firebase console when deploying. |
