import type { FormPageContent } from './types';

/** /get-started/ · FormPage (business). Title, H1 and description: reference/sitemap.csv. */
const page: FormPageContent = {
  template: 'form',
  meta: {
    title: 'Get started with HeyLane Business',
    description: 'Choose your business category and prepare your HeyLane onboarding enquiry.',
    noindex: true,
  },
  hero: {
    eyebrow: 'Get Started',
    h1: 'Let’s find your lane',
    lead: 'Choose your business category and prepare your HeyLane onboarding enquiry.',
  },
  form: {
    title: 'Onboarding enquiry',
    endpoint: 'demo',
    source: 'business.heylane.in/get-started',
    fields: [
      { name: 'name', label: 'Your name', type: 'text', required: true, autoComplete: 'name' },
      { name: 'business', label: 'Business name', type: 'text', required: true, autoComplete: 'organization' },
      {
        name: 'category',
        label: 'Business category',
        type: 'select',
        required: true,
        options: [
          { value: 'cafes', label: 'Café' },
          { value: 'restaurants', label: 'Restaurant' },
          { value: 'hotel', label: 'Hotel' },
          { value: 'guesthouse', label: 'Guest house' },
          { value: 'homestay', label: 'Homestay' },
          { value: 'grocery-kirana', label: 'Grocery & Kirana' },
          { value: 'pharmacies', label: 'Pharmacy' },
          { value: 'clinics', label: 'Clinic' },
          { value: 'salons', label: 'Salon' },
        ],
      },
      {
        name: 'plan',
        label: 'Plan of interest',
        type: 'select',
        required: true,
        options: [
          { value: 'base', label: 'Lane Base — ₹8,500/year' },
          { value: 'growth', label: 'Lane Growth — ₹10,899/year' },
          { value: 'pro', label: 'Lane Pro — ₹12,000/year' },
          { value: 'custom', label: 'Custom — Built around you' },
        ],
      },
      { name: 'email', label: 'Email', type: 'email', required: true, autoComplete: 'email' },
      { name: 'phone', label: 'Phone (optional)', type: 'tel', autoComplete: 'tel' },
      { name: 'message', label: 'Notes on your setup (optional)', type: 'textarea', placeholder: 'Number of counters, current billing setup, timing …' },
    ],
    submit: 'Submit onboarding enquiry',
    status: {
      notSent: 'This is a design preview, so nothing was sent. The live site will connect this form.',
      sent: 'Thank you. We have received your onboarding enquiry and will contact you shortly.',
      failed: 'That did not go through. Please try again in a moment.',
      invalid: 'Please fill in the highlighted fields.',
    },
    note: {
      text: 'See how this website handles your details in',
      link: { label: 'the privacy page', href: '/privacy/', audience: 'business' },
    },
  },
  aside: {
    title: 'What happens next',
    items: [
      'We review your category and plan requirements',
      'Our team schedules a convenient time for onboarding and counter configuration',
      'No online account is created directly by this form; onboarding is handled with personal support',
    ],
  },
  blocks: [
    {
      type: 'split',
      id: 'billing-preview',
      title: 'Counter billing from day one',
      body: 'Every plan starts with fast counter billing, menu or catalogue management, and clear daily sales reporting.',
      points: [
        'Billing, inventory and sales reports on every plan',
        'Customer profiles and member passes from Lane Growth',
      ],
      demo: { key: 'billing' },
    },
  ],
};

export default page;

