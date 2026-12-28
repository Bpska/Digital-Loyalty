import { BillingDemoLazy, ChatDemoLazy, ChatPhoneDemoLazy, SafetyPhoneDemoLazy, VibesDemoLazy } from '@/components/demos/lazy';
import { IndustryCard } from '@/components/demos/business/IndustryCard';
import type { DemoRef } from '@/content/pages/types';

/**
 * Renders one product demo by key (content/pages/types.ts → DemoKey). The demos already carry
 * their own honesty labels inside the frame, so nothing is added around them. Phones are sized
 * by height, windows by width, as on the homepages.
 */
export function DemoSlot({ demo }: { demo: DemoRef }) {
  switch (demo.key) {
    case 'billing':
      return <BillingDemoLazy />;
    case 'business-chat':
      return <ChatDemoLazy />;
    case 'vibes-phone':
      return <VibesDemoLazy place={demo.slug} className="mx-auto h-[min(680px,78svh)] w-auto min-w-0 max-w-full" />;
    case 'chat-phone':
      return <ChatPhoneDemoLazy place={demo.slug} className="mx-auto h-[min(600px,72svh)] w-auto max-w-full" />;
    case 'safety-phone':
      return <SafetyPhoneDemoLazy className="mx-auto h-[min(600px,72svh)] w-auto max-w-full" />;
    case 'industry-card':
      return demo.slug ? <IndustryCard slug={demo.slug} className="mx-auto max-w-[440px]" /> : null;
  }
}
