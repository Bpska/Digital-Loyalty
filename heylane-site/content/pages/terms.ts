import type { LegalPageContent } from './types';

/**
 * /terms/ · LegalPage (customer). Title, H1 and description: reference/sitemap.csv.
 * Only covers the marketing website, illustrative previews and planned features.
 * TODO(owner): formal legal review, effective date, operator legal name and support contact details.
 * TODO(owner): verify corporate entity name, registered office address and jurisdiction; specify governing law, dispute resolution clauses and a legal-notices contact email.
 */
const page: LegalPageContent = {
  template: 'legal',
  meta: {
    title: 'Website terms | HeyLane',
    description: 'Terms for using this HeyLane marketing website and its illustrative previews.',
    noindex: true,
  },
  hero: {
    h1: 'Website terms',
    lead: 'Terms for using this HeyLane marketing website and its illustrative previews.',
  },
  sections: [
    {
      heading: 'About this website',
      paragraphs: [
        'These website terms apply to your use of the heylane.in marketing website. The upcoming HeyLane mobile application will operate under its own end-user terms and conditions upon launch.',
        'This website is operated by Logisaar Technologies Pvt Ltd in Bhubaneswar, Odisha.',
      ],
    },
    {
      heading: 'Illustrative previews and sample data',
      paragraphs: [
        'Screenshots, interactive device previews, maps, merchant listings, receipts and customer reviews shown on this website are illustrative samples only.',
        'They do not constitute live business listings, active reservations, endorsed ratings or commercial commitments.',
      ],
    },
    {
      heading: 'Planned services and future features',
      paragraphs: [
        'Features such as HeyLane Rides, Wallet and Ride Safety tools are currently in development and labelled as planned or coming soon.',
        'They are not active or available for booking, payment or emergency response on this website or at the present time.',
      ],
    },
    {
      heading: 'No online transactions',
      paragraphs: [
        'No payments, transactions or commercial purchases take place on this marketing website.',
        'Form submissions (such as early access registrations) express interest only and do not establish a binding contract or account creation.',
      ],
    },
    {
      heading: 'Changes and updates',
      paragraphs: [
        'Information, design previews and planned features may be updated or modified as development progresses prior to public launch.',
        'Contact details for legal notices will be published before launch.',
      ],
    },
  ],
};

export default page;

