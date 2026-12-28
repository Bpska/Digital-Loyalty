import type { FormPageContent } from './types';

/** /get-app/ · FormPage (customer). Title, H1 and description: reference/sitemap.csv. */
const page: FormPageContent = {
  template: 'form',
  meta: {
    title: 'HeyLane app availability | Bhubaneswar, Odisha',
    description: 'Check official app access and the HeyLane rollout, starting in Bhubaneswar and expanding across Odisha within one year.',
    noindex: true,
  },
  hero: {
    eyebrow: 'App Availability',
    h1: 'Your neighbourhood. Coming together',
    lead: 'Check official app access and the HeyLane rollout, starting in Bhubaneswar and expanding across Odisha within one year.',
  },
  form: {
    title: 'Get early access',
    endpoint: 'earlyAccess',
    source: 'heylane.in/get-app',
    fields: [
      { name: 'email', label: 'Email address', type: 'email', required: true, autoComplete: 'email' },
    ],
    submit: 'Join early access',
    status: {
      notSent: 'This is a design preview, so nothing was sent. The live site will connect this form.',
      sent: 'Thank you. We have recorded your email and will let you know when the app is ready.',
      failed: 'That did not go through. Please try again in a moment.',
      invalid: 'Please enter a valid email address.',
    },
    note: {
      text: 'See how this website handles your details in',
      link: { label: 'the privacy page', href: '/privacy/', audience: 'customer' },
    },
  },
  aside: {
    title: 'App access status',
    items: [
      'The HeyLane mobile app is currently in active private development',
      'No app-store links or store badges are active at this stage',
      'Leave your email to receive direct invitations as rollout begins in Bhubaneswar',
    ],
  },
  blocks: [
    {
      type: 'rollout',
      title: 'Rollout plan',
      lead: 'HeyLane launches in Bhubaneswar first before expanding to other cities. No launch dates are confirmed.',
      steps: [
        { when: 'Now', where: 'Bhubaneswar' },
        { when: 'Within one year', where: 'Across Odisha' },
        { when: 'Next', where: 'Other Indian states' },
      ],
    },
    {
      type: 'split',
      id: 'app-preview',
      title: 'Built around your daily places',
      body: 'Find neighbourhood spots on Lane Maps, message businesses directly in HeyLane Chat, and collect points that turn into member perks.',
      points: [
        'Direct chat with local business teams',
        'Your member passes show in conversation threads',
      ],
      demo: { key: 'chat-phone' },
    },
  ],
};

export default page;

