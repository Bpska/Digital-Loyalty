export const PRIVACY_POLICY_VERSION = '2026-12-india-v1';

export const GRIEVANCE_OFFICER = {
  name: 'HeyLane Privacy & Grievance Office (Pending Legal Confirmation)',
  email: 'privacy@heylane.in',
  responseSlaHours: 24,
  resolutionSlaDays: 15,
} as const;

export const OPTIONAL_PRIVACY_PURPOSES = [
  'screen_time_analytics',
  'cart_funnel_analytics',
  'marketing_notifications',
  'contacts_sync',
] as const;

export type OptionalPrivacyPurpose = (typeof OPTIONAL_PRIVACY_PURPOSES)[number];

export const PRIVACY_PURPOSE_META: Record<
  OptionalPrivacyPurpose,
  { label: string; description: string; legalBasis: string; defaultGranted: boolean }
> = {
  screen_time_analytics: {
    label: 'Screen-Time & Engagement Analytics',
    description: 'Measures active screen dwell time and navigation flow to improve app usability.',
    legalBasis: 'DPDP Act s.6 Explicit Consent (Optional)',
    defaultGranted: false,
  },
  cart_funnel_analytics: {
    label: 'Cart & Checkout Funnel Analytics',
    description: 'Records cart additions, removals, and checkout drop-offs to diagnose booking/order issues.',
    legalBasis: 'DPDP Act s.6 Explicit Consent (Optional)',
    defaultGranted: false,
  },
  marketing_notifications: {
    label: 'Promotional Offers & Campaigns',
    description: 'Sends merchant offers, loyalty rewards, and campaign alerts via push or in-app messages.',
    legalBasis: 'DPDP Act s.6 Explicit Consent (Optional)',
    defaultGranted: false,
  },
  contacts_sync: {
    label: 'Contacts Discovery',
    description: 'Matches device phone numbers to discover friends already using HeyLane.',
    legalBasis: 'DPDP Act s.6 Explicit Consent (Optional)',
    defaultGranted: false,
  },
};

export const RETENTION_POLICIES = [
  {
    key: 'user_soft_delete_grace',
    label: 'Deleted User Account Grace Window',
    retentionDays: 30,
    rule: 'DPDP Act s.8(7) & Rules 2025 Rule 8',
  },
  {
    key: 'mobile_activity_events',
    label: 'Screen-Time & Cart Funnel Telemetry',
    retentionDays: 90,
    rule: 'DPDP Act s.8(7) Storage Limitation (purged immediately on withdrawal)',
  },
  {
    key: 'hotel_kyc_grc',
    label: 'Hotel Guest KYC & Digital GRC',
    retentionDays: 365,
    rule: 'Sarais Act / Form-C & DPDP Rules 2025 Rule 8 (confirm with legal)',
  },
  {
    key: 'cert_in_system_logs',
    label: 'ICT System & Security Logs',
    retentionDays: 180,
    rule: 'CERT-In Directions 2022 (Mandatory 180-day rolling retention in India)',
  },
  {
    key: 'dpdp_access_logs',
    label: 'Personal Data Access & Audit Logs',
    retentionDays: 365,
    rule: 'DPDP Rules 2025 Rule 6 (Mandatory 1-year log retention)',
  },
] as const;

export const CERT_IN_CATEGORIES = [
  'Targeted scanning/probing of critical networks/systems',
  'Compromise of critical systems/information',
  'Unauthorised access of IT systems/data',
  'Defacement of website or intrusion into a website',
  'Malicious code attacks (ransomware/worm/trojan)',
  'Data Breach',
  'Data Leak',
  'Attacks on servers / database / cloud',
  'Identity theft, spoofing and phishing attacks',
  'Denial of Service (DoS/DDoS)',
] as const;

export const DPDP_BREACH_CATEGORIES = [
  'Unauthorized disclosure of personal data',
  'Accidental loss or exposure of customer records',
  'Unauthorized modification or destruction of personal data',
  'Cross-tenant data exposure',
  'Third-party processor breach affecting Data Principals',
] as const;
