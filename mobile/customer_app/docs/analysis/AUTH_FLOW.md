# Authentication flow

## Current web behaviour

The web client restores `user` and `accessToken` from localStorage, then validates the token with `GET /auth/me`. Customer routes accept only role `CUSTOMER`; missing or mismatched users are redirected to `/login`.

### Password registration

1. Customer supplies name, email, phone and password.
2. `POST /auth/register` is called.
3. If `requiresVerification`, navigation continues to `/verify-email` with user id and email.
4. Otherwise the returned user/access token is persisted and the customer enters `/dashboard`.

### Password login

1. `POST /auth/login` with normalized email and password.
2. Incorrect credentials show `Incorrect email/phone or password. Please try again.`
3. Unverified legacy users continue through email OTP.
4. Successful customer login returns to a pending check-in deep link when present; otherwise `/dashboard`.

### Phone OTP

`POST /auth/otp/send`, then `POST /auth/otp/verify` with a six-digit code. A successful response creates the same session as password login.

### Email verification

The verification route requires a user id and email. It accepts six digits, provides resend with a countdown, and routes by role after success. Customer success goes to `/dashboard`.

### Google

The Google Identity script returns an ID token. `POST /auth/google` may return `newUser`, requiring phone completion, or a complete user/token session.

### Forgot password

The screen sends an email OTP, accepts OTP plus a new password/confirmation, then shows a success state and returns to sign-in.

### Refresh and expiry

The Axios client allows only one refresh request at a time. Other failed requests wait in a queue and replay with the new access token. Refresh failure clears local state and emits `auth-changed`; route guards subsequently return to login.

### Logout and deletion

Logout attempts the API but clears local state even if the request fails. Account deletion requires typing the current phone number, calls the delete endpoint, and then logs out.

## Native design

- Access token: memory only.
- Refresh token and stable device id: `flutter_secure_storage`.
- `SessionController` performs restoration, refresh, logout and deletion cleanup.
- Dio refresh uses one `Completer`; queued requests replay once.
- Refresh failure atomically clears secure storage, encrypted Drift data and navigation state, then routes to login.
- Pending App Link is retained through login and email verification.
- Google uses the native Google sign-in flow, then exchanges its ID token with NestJS.
- No production logs contain tokens, email addresses or phone numbers.

## Blocking contract questions

1. Nest refresh currently appears browser/session oriented; mobile refresh-token request/rotation/revocation schemas are absent.
2. Customer registration, OTP, email verification, Google, forgot/reset password, `/auth/me`, logout and account deletion are not implemented in NestJS.
3. Token audience/realm requirements for `CUSTOMER` are not finalized.
