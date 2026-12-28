import { JsonLd } from '@/components/seo/JsonLd';
import { homeMeta } from '@/content/pages/homes';
import { SiteShell } from '@/components/layout/SiteShell';
import { RefreshTriggers } from '@/components/motion/RefreshTriggers';
import { Hero } from '@/components/sections/customer/Hero';
import { Manifesto } from '@/components/sections/customer/Manifesto';
import { HowItWorks } from '@/components/sections/customer/HowItWorks';
import { Places } from '@/components/sections/customer/Places';
import { Vibes } from '@/components/sections/customer/Vibes';
import { Chat } from '@/components/sections/customer/Chat';
import { Passes } from '@/components/sections/customer/Passes';
import { Rides } from '@/components/sections/customer/Rides';
import { Local } from '@/components/sections/customer/Local';
import { Finale } from '@/components/sections/customer/Finale';

/** heylane.in home, section blueprint v2 (docs/08-DIRECTION-V2.md → Customer homepage) */
export function CustomerHome() {
  return (
    <SiteShell audience="customer" initialTheme="night">
      <Hero />
      <Manifesto />
      <HowItWorks />
      <Places />
      <Vibes />
      <Chat />
      <Passes />
      <Rides />
      <Local />
      <Finale />
      <RefreshTriggers />
      <JsonLd audience="customer" route="" meta={homeMeta.customer} />
    </SiteShell>
  );
}
