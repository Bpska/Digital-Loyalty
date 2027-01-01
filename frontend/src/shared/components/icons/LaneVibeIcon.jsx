import { createLucideIcon } from 'lucide-react';

/** Lane Vibe: a place on your lane with a pulse inside it. */
const LaneVibeIcon = createLucideIcon('LaneVibe', [
  ['path', { d: 'M12 22s-8-6.2-8-12a8 8 0 0 1 16 0c0 5.8-8 12-8 12Z', key: 'pin' }],
  ['path', { d: 'M7 10.5h2.2L11 7l2.2 6.5 1.4-3H17', key: 'pulse' }],
]);

export default LaneVibeIcon;
