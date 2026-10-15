# Customer form inventory

## Login and registration

| Form | Fields | Rules observed | Submit/disabled behaviour |
|---|---|---|---|
| Customer password login | Email, password | Email is required and normalized; password required, backend accepts 6–128 for login. | Disabled while loading or fields empty. Verification response changes route. |
| Customer registration | Name, email, phone, password | Name required (API inventory: 2–100); valid email; phone normalized with country prefix and API range 10–15; password minimum 8, maximum 128. | Disabled until all values exist and password length is at least 8. |
| Phone OTP | Phone, OTP | Phone required; OTP exactly six numeric digits. | Send and verify have separate loading states. |
| Google completion | Phone | Required when backend marks Google user as new. | Exchanges ID token plus phone. |

Common credential error: `Incorrect email/phone or password. Please try again.`

## Email verification

- OTP: six separate numeric inputs, exactly six digits.
- Auto-advance between cells; backspace returns to prior cell.
- Verify disabled until complete or while loading.
- Resend disabled during request/countdown.
- Resend failure: `Failed to resend OTP. Please try again.`

## Forgot/reset password

- Step 1: valid, non-empty email.
- Step 2: six-digit OTP; new password minimum 8; confirmation must match.
- Buttons are disabled for invalid/incomplete state and while submitting.
- Success presents `Your password has been successfully reset.` and `Go to Sign In`.

## Check-in

- Primary input comes from scanned URL/QR: `businessId`, `branchId`, signed `token`.
- Manual/URL handling must reject incomplete or malformed codes.
- Location permission is requested in context. Coordinates are attached when available.
- Check-in is an online-only operation; duplicate/daily-limit/server errors remain visible with retry.

## Review

- Business id required in route.
- Rating/context drives suggestion generation.
- A generated suggestion can be selected/copied, then the user explicitly opens Google/social destination.
- Never auto-post a review.

## Profile

| Field/action | Rule/message |
|---|---|
| Name | Required before update; sent with email. |
| Email | Required and validated as an email. |
| Avatar | Image input; web rejects over 2 MiB with `Image size must be less than 2MB.` Native adds crop/compression before upload. |
| Delete confirmation | Entered phone must match account phone exactly; mismatch shows `Phone number verification mismatch`. |
| Delete submit | Disabled while deleting; API errors fall back to `Deletion failed`. |

## Validation implementation rule

Validators belong in feature domain code and are reused by widget tests. All visible strings must be ARB keys; no hard-coded copy in widgets. Backend errors are mapped to field or form failures without exposing internal messages.
