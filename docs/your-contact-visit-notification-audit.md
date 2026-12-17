# “Your Contact” visit-notification audit

Status: audit complete; implementation is pending product-rule confirmation.
No application or notification behavior was changed for this task.

## Existing flow

- No entry with the literal “Your Contact” label was found in the current Flutter
  code. The closest implemented entry is **Circle's picks** in Lane Maps. Home's
  **From your circle** section currently shows an empty-state placeholder.
- Circle's picks requests `/customer/circle/picks` for the signed-in account.
  The backend uses followed users' saved branch picks, returning distinct branch
  IDs. It does not return the recommending user's identity or a saved alias.
- Lane Maps `_openPlacePage` opens the same PlacePagePlaceholder route for all
  filters. It passes business/branch/details, but no contact-origin marker,
  recommending-contact identity, sharing consent or logical visit ID.
- PlacePageScreen fetches `/customer/place-profile` with business/branch IDs.
  Its success path updates the rendered profile and distance; no contact-visit
  notification request is made. The backend profile-read method likewise does
  not create this notification.
- Generic screen analytics has event IDs and visit counts, but its input has no
  contact-source/name-sharing fields. Analytics deduplication is not a
  once-per-contact-visit notification mechanism.
- Existing notification feeds and the Firebase push service are available for
  reuse. No dedicated contact-profile-visit notification path was found, so there
  is currently no defined recipient or displayed saved contact name for it.

## Names and consent

ContactsPermissionScreen requests access to contacts and reads **phone numbers
only** through FastContacts. Its existing Firestore sync writes normalized phone
numbers and the signed-in user's own profile name. It does not read or upload
saved address-book display names.

The current `contacts_sync` product-purpose description is friend discovery by
matching phone numbers. No approved rule was found that defines disclosure of a
saved alias in visit notifications. Access to read the address book must not be
silently treated as confirmation of the new sharing behavior.

Questions sent to the product owner and still pending:

1. Recipient: business owner, recommending contact, or both?
2. Whose name is displayed, and on whose phone is that name saved?
3. When/how is sharing consent requested, and what exact fallback is used if
   consent is declined or no name is available?
4. Does “Your Contact” mean Circle's picks in Lane Maps or a different entry?

Until those answers arrive, no saved names are newly collected, transmitted,
logged or used in a notification by this work.

## Checks completed

- Traced the map-filter provider, profile navigation, profile fetch, contact
  permission/sync, screen analytics, backend notification feed and push service.
- Searched product/privacy-purpose definitions and repository documentation.
- **15 backend tests passed** across existing activity, privacy-compliance and
  customer-messaging suites.
- The existing Lane Maps filter widget test **failed** on a horizontal overflow
  in its nearby-places header (`lane_maps_screen.dart`, row near line 1483).
  That source was not changed by this task. This is a baseline layout failure,
  not evidence of a working contact-visit notification.

## Unverified / blocked pending confirmation

Test-account notification delivery, correct recipient/name, decline/unavailable
fallback, Search/Home exclusion, successful-open timing and retry/refresh
deduplication have not been verified for the requested feature. No notification
was triggered, since the intended recipient and sharing policy remain undefined.

Only this audit report was added for the current task.
