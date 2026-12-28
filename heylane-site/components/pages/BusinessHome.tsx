import { SiteShell } from '@/components/layout/SiteShell';
import { RefreshTriggers } from '@/components/motion/RefreshTriggers';
import { Hero } from '@/components/sections/business/Hero';
import { Question } from '@/components/sections/business/Question';
import { BlueOcean } from '@/components/sections/business/BlueOcean';
import { Tour } from '@/components/sections/business/Tour';
import { Industries } from '@/components/sections/business/Industries';
import { ReturnLoop } from '@/components/sections/business/ReturnLoop';
import { Builder } from '@/components/sections/business/Builder';
import { Chat } from '@/components/sections/business/Chat';
import { Plans } from '@/components/sections/business/Plans';
import { Founding } from '@/components/sections/business/Founding';
import { JsonLd } from '@/components/seo/JsonLd';
import { homeMeta } from '@/content/pages/homes';

/**
 * business.heylane.in home, section blueprint v2 (docs/08-DIRECTION-V2.md → Business homepage).
 * "Be found. Stay in their circle" (Connect) was dropped in phase 2.6: it repeated the Blue Ocean section and the tour.
 * Its one unique fact (offer reach, 5 km on Growth and 15 km on Pro) now sits in the tour's Passes step.
 */
export function BusinessHome() {
  return (
    <SiteShell audience="business" initialTheme="night">
      <Hero />
      <Question />
      <BlueOcean />
      <Tour />
      <Industries />
      <ReturnLoop />
      <Chat />
      <Builder />
      <Plans />
      <Founding />
      <RefreshTriggers />
      <JsonLd audience="business" route="" meta={homeMeta.business} />
    </SiteShell>
  );
}
