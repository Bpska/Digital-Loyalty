import type { FormPageContent } from './types';

/**
 * /book-demo/ · FormPage example (business). Also the pattern for /get-started/ and /get-app/.
 * The form posts JSON to NEXT_PUBLIC_DEMO_ENDPOINT. With no endpoint it says plainly that nothing was sent.
 * TODO(owner): approve the confirmation and error wording; "Be one of the first businesses on the lane" needs approval before launch.
 */
const page: FormPageContent = {
  template: 'form',
  meta: {
    title: 'Plan your HeyLane demo',
    description: 'Prepare a demo enquiry for the tools, loyalty and membership programme your business needs.',
    noindex: true,
  },
  hero: {
    eyebrow: 'Book a demo',
    h1: 'Let’s find your lane',
    lead: 'Tell us about your business and what you want to run, and we will plan the demo around it.',
  },
  form: {
    title: 'Your demo enquiry',
    endpoint: 'demo',
    source: 'business.heylane.in/book-demo',
    fields: [
      { name: 'name', label: 'Your name', type: 'text', required: true, autoComplete: 'name' },
      { name: 'business', label: 'Business name', type: 'text', required: true, autoComplete: 'organization' },
      {
        name: 'category',
        label: 'Business type',
        type: 'select',
        required: true,
        options: [
          { value: 'cafes', label: 'Café' },
          { value: 'restaurants', label: 'Restaurant' },
          { value: 'accommodation', label: 'Accommodation' },
          { value: 'grocery-kirana', label: 'Grocery & Kirana' },
          { value: 'pharmacies', label: 'Pharmacy' },
          { value: 'clinics', label: 'Clinic' },
          { value: 'salons', label: 'Salon' },
        ],
      },
      { name: 'email', label: 'Email', type: 'email', required: true, autoComplete: 'email' },
      { name: 'phone', label: 'Phone (optional)', type: 'tel', autoComplete: 'tel' },
      { name: 'message', label: 'What would you like to see?', type: 'textarea', placeholder: 'Billing, stock, loyalty, HeyLane Chat …' },
    ],
    submit: 'Send enquiry',
    status: {
      notSent: 'This is a design preview, so nothing was sent. The live site will connect this form.',
      sent: 'Thanks. We have your enquiry and will be in touch about your demo.',
      failed: 'That did not go through. Please try again in a moment.',
      invalid: 'Please fill in the highlighted fields.',
    },
    note: { text: 'See how this website handles your details in', link: { label: 'the privacy page', href: '/privacy/', audience: 'business' } },
  },
  aside: {
    title: 'What to tell us',
    items: ['What kind of business you run', 'Which tools you need first: billing, stock, chat or loyalty', 'The loyalty or membership programme you would like to offer'],
  },
  blocks: [
    {
      type: 'split',
      id: 'billing',
      title: 'What the demo starts with',
      body: 'Every demo starts at the counter: a bill is completed, the customer is recognised and the visit is counted.',
      demo: { key: 'billing' },
    },
  ],
};

export default page;
