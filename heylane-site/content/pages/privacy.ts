import type { LegalPageContent } from './types';

/**
 * /privacy/ · LegalPage example (customer). Also the pattern for /terms/ and the business pair.
 * Only states what this website does today: it has forms, no accounts, and no analytics or cookie code.
 * TODO(owner): legal review of this text, the date it applies from, the support contact, and any
 * analytics or cookies added before launch. Nothing here is legal advice.
 */
const page: LegalPageContent = {
  template: 'legal',
  meta: {
    title: 'Website privacy | HeyLane',
    description: 'How this HeyLane marketing website handles your data and choices.',
    noindex: true,
  },
  hero: {
    h1: 'Website privacy',
    lead: 'How this HeyLane marketing website handles your data and choices.',
  },
  sections: [
    {
      heading: 'What this page covers',
      paragraphs: [
        'This page is about the heylane.in marketing website only. It is not about the HeyLane app, which has its own terms and privacy information when it launches.',
        'The website is run by Logisaar Technologies Pvt Ltd in Bhubaneswar, Odisha.',
      ],
    },
    {
      heading: 'What you can send us here',
      paragraphs: ['The website has no accounts and no sign-in. The only way to send us anything is a form on the page, for example the early access form.'],
      list: ['An early access form asks for your email address.', 'The form on the business site asks for details about your business and how to reach you.'],
    },
    {
      heading: 'Where form details go',
      paragraphs: [
        'A form sends what you type to an endpoint we configure for it. Until an endpoint is connected, a form tells you plainly that nothing was sent.',
        'We do not ask for a payment method, a password, your location, your contacts or any messaging permission on this website.',
      ],
    },
    {
      heading: 'Sample content',
      paragraphs: ['Reviews, bills, balances and maps shown on this website are samples or illustrations, and are labelled that way. They are not real customers or real businesses.'],
    },
    {
      heading: 'Contact and your choices',
      paragraphs: ['Support contact details are not published yet. They will be added here before launch, along with how to ask us to delete details you sent.'],
    },
  ],
};

export default page;
