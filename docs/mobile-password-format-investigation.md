# Lane Vibe password format investigation

## Confirmed policy

Confirmed by the product owner in this session on December 12, 2026:

- New passwords: 8–128 characters; no required uppercase letters, numbers or symbols.
- Login: accept existing passwords unchanged, including older formats.
- Do not trim, normalize or substitute passwords. Spaces remain part of the value.

The backend's existing `class-validator` Length semantics remain authoritative
for new passwords. The Flutter validator now uses the same Unicode counting,
including surrogate pairs and presentation selectors. Login and current-password
DTOs require nonempty strings; they no longer apply new-password length limits.
Registration, Reset Password and both Change Password APIs retain the approved
8–128 rule for the new password.

## Screen inventory and reproduction

Only dummy values are used below. No passwords are written to application logs.

### Sign Up — active AuthScreen registration mode

1. Open Register. Enter the dummy name `Dummy Customer`, email
   `dummy@example.test`, and phone `9876543210`.
2. Enter the emoji `😀` repeated seven times in Password and Confirm Password.
3. Submit. Previously Flutter counted 14 UTF-16 units and accepted the input;
   the backend counted seven characters and rejected it.
4. Conversely, 65 repetitions were rejected by Flutter's separate 128-unit cap
   even though the backend accepted the 65-character password.

The initial failing regression test reproduced the seven-character mismatch.
The shared validator also previously omitted a maximum; AuthScreen had its own
separate maximum check. Both checks now use one backend-compatible validator.
The creation field shows the confirmed requirements and specific required,
minimum or maximum messages. Correcting the value clears the validation error.

### Login — active AuthScreen login mode

1. Use the isolated existing-account fixture `legacy-test-user`, whose stored
   Argon2 hash represents the dummy six-character password `old123`.
2. Previously the mobile form allowed submission but LoginDto rejected the
   credential before the stored hash could be checked.
3. Login now allows the existing credential through to hash verification.
   Editing input also clears an obsolete server error.

### Profile Setup — legacy screen definition

This screen exists in source but no current navigation caller was found.

1. Render ProfileSetupScreen, enter `Dummy Customer`, then enter the dummy
   password `  demo  ` (two spaces on each side, eight characters total).
2. Previously the screen trimmed it to four characters before submission,
   causing a backend length failure and changing the intended credential.
3. Leaving the field empty previously substituted a fixed shared password.

The screen now requires an explicit valid password, preserves the exact input,
shows requirements and inline errors, and provides show/hide controls. Password
autocorrection and suggestions remain disabled even when the value is visible.

### Reset Password and Change Password

Backend DTOs/endpoints and mobile repository methods exist. No corresponding
Flutter screen or caller was found, so no new password-management screen was
introduced. Tests cover the backend new-password rules and compatibility of
current-password verification with legacy credentials.

## Validation

16 Flutter tests and 29 backend tests pass. Coverage includes:

- Required input, seven/eight/128/129-character boundaries.
- Letters-only, digits-only and surrounding spaces without extra format rules.
- Surrogate-pair and presentation-selector Unicode cases.
- Sign Up confirmation, corrected errors and a small viewport with keyboard open.
- Login preservation of spaces and legacy formats; obsolete errors clear on edit.
- Profile Setup: no blank default, preserved spaces, show/hide and input settings.
- Reset and Change Password DTOs with every confirmed rule.
- Successful Argon2 verification for the isolated existing legacy account fixture.

Backend test titles identify cases without printing submitted passwords. Existing
request-log redaction already covers password, currentPassword and newPassword.
The legacy-account check uses a stored-hash fixture with a stubbed repository;
no live account or external database was used, and no real-device UI check was
performed.

Run from `mobile/customer_app`:

```powershell
flutter test --no-pub test/features/auth/auth_validators_test.dart test/screens/auth_screen_test.dart
```

Run from the repository root:

```powershell
npm run test --workspace=@logisaar/api -- --runTestsByPath src/modules/identity/dto/password-policy.spec.ts src/modules/identity/identity.service.spec.ts
```
