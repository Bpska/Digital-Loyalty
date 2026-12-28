import type { LegalPageContent } from './types';

/**
 * /terms/ · LegalPage (business). Title, H1 and description: reference/sitemap.csv.
 * Commercial principles, marketing previews and planned service status.
 * TODO(owner): formal legal review, effective date, corporate operator name and dispute resolution terms.
 * TODO(owner): confirm legal entity and jurisdiction; confirm tax treatment, payment schedules and renewal terms; add contact email for commercial and legal communications.
 */
const page: LegalPageContent = {
  template: 'legal',
  meta: {
    title: 'Website terms | HeyLane Business',
    description: 'Marketing website terms, illustrative examples and commercial details.',
    noindex: true,
  },
  hero: {
    h1: 'Website terms',
    lead: 'Marketing website terms, illustrative examples and commercial details.',
  },
  sections: [
    {
      heading: 'Marketing site only',
      paragraphs: [
        'These terms apply to the business.heylane.in website. This website provides information, interactive demonstrations and enquiry forms regarding HeyLane software for local businesses.',
        'Operated by Logisaar Technologies Pvt Ltd in Bhubaneswar, Odisha.',
      ],
    },
    {
      heading: 'Illustrative previews and demo data',
      paragraphs: [
        'Product demonstrations, simulated screens, billing figures, customer names and analytics charts on this site are illustrative examples intended to depict software workflows.',
        'They do not constitute actual performance metrics, assured transaction volumes or customer acquisition promises.',
      ],
    },
    {
      heading: 'Commercial terms and plan pricing',
      paragraphs: [
        'Listed plan prices (Lane Base at ₹8,500/year, Lane Growth at ₹10,899/year, Lane Pro at ₹12,000/year) are per business per year, plus applicable taxes.',
        'Final commercial terms and software licensing are subject to a formal signed subscription agreement during onboarding.',
        'Tax treatment, payment schedules and renewal terms will be confirmed in your subscription agreement.',
      ],
    },
    {
      heading: 'Planned features and capacity add-ons',
      paragraphs: [
        'Features described as planned (including HeyLane Rides driver subscriptions, promotional capacity add-ons and payment wallet modules) are in development and not yet live.',
        'Rates for planned capacity add-ons will be confirmed prior to general commercial availability.',
      ],
    },
    {
      heading: 'Enquiries and communications',
      paragraphs: [
        'Submitting a demo or onboarding enquiry does not bind either party to a contract or software deployment.',
        'Contact details for commercial and legal communications will be published before launch.',
      ],
    },
  ],
};

export default page;

