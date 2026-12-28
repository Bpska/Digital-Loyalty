import type { LegalPageContent } from './types';

/**
 * /privacy/ · LegalPage (business). Title, H1 and description: reference/sitemap.csv.
 * Matches code: demo and onboarding enquiry forms, no accounts, no analytics or cookies on this marketing site.
 * TODO(owner): formal legal review, effective date, support email and registered office address.
 * TODO(owner): verify corporate identity and official contact channels; add privacy contact email and turnaround timeline.
 */
const page: LegalPageContent = {
  template: 'legal',
  meta: {
    title: 'Website privacy | HeyLane Business',
    description: 'Information about website data and demo enquiries.',
    noindex: true,
  },
  hero: {
    h1: 'Website privacy',
    lead: 'Information about website data and demo enquiries.',
  },
  sections: [
    {
      heading: 'Scope of this policy',
      paragraphs: [
        'This privacy policy applies exclusively to the business.heylane.in marketing website. The HeyLane business dashboard and partner applications will have separate terms upon operational launch.',
        'Operated by Logisaar Technologies Pvt Ltd in Bhubaneswar, Odisha.',
      ],
    },
    {
      heading: 'Enquiry forms and submitted information',
      paragraphs: [
        'This website does not provide user logins, passwords or authenticated merchant accounts. Information is only submitted when you voluntarily complete an enquiry form (such as booking a demo or onboarding registration).',
      ],
      list: [
        'Demo enquiry form: collects your name, business name, category, email, optional phone number and message.',
        'Onboarding enquiry form: collects your name, business name, category, plan of interest, email, optional phone number and notes.',
      ],
    },
    {
      heading: 'Where your form details are sent',
      paragraphs: [
        'Form details are transmitted to secure internal endpoints configured for enquiry processing. If an endpoint is not configured, the website clearly informs you that nothing was sent.',
        'We never ask for payment card numbers, bank credentials, tax passwords or customer databases through this website.',
      ],
    },
    {
      heading: 'Cookies and analytics tracking',
      paragraphs: [
        'This marketing website does not deploy third-party advertising trackers, profiling cookies or tracking beacons.',
        'Interactive device demonstrations run locally in your browser and do not collect usage metrics or contact data.',
      ],
    },
    {
      heading: 'Contact and data removal requests',
      paragraphs: [
        'If you submitted an enquiry and wish to update or delete the details provided, contact our team. Contact details will be published before launch.',
      ],
    },
  ],
};

export default page;

