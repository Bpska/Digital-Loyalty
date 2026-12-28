import { SiteShell } from '@/components/layout/SiteShell';
import { RefreshTriggers } from '@/components/motion/RefreshTriggers';
import type { PageContent } from '@/content/pages/types';
import type { Audience } from '@/lib/site';
import { AboutPage } from './templates/AboutPage';
import { CategoryPage } from './templates/CategoryPage';
import { CityPage } from './templates/CityPage';
import { FeaturePage } from './templates/FeaturePage';
import { FormPage } from './templates/FormPage';
import { HubPage } from './templates/HubPage';
import { IndustryPage } from './templates/IndustryPage';
import { LegalPage } from './templates/LegalPage';

function body(content: PageContent, audience: Audience) {
  switch (content.template) {
    case 'category':
      return <CategoryPage content={content} />;
    case 'industry':
      return <IndustryPage content={content} />;
    case 'feature':
      return <FeaturePage content={content} audience={audience} />;
    case 'hub':
      return <HubPage content={content} audience={audience} />;
    case 'city':
      return <CityPage content={content} audience={audience} />;
    case 'form':
      return <FormPage content={content} audience={audience} />;
    case 'legal':
      return <LegalPage content={content} />;
    case 'about':
      return <AboutPage content={content} audience={audience} />;
  }
}

/**
 * Renders one page of content/pages/ inside the site shell. The header starts night only when
 * the hero is night, so it never flashes the wrong colour.
 */
export function PageRenderer({ content, audience }: { content: PageContent; audience: Audience }) {
  const night = 'hero' in content && 'tone' in content.hero && content.hero.tone === 'night';
  return (
    <SiteShell audience={audience} initialTheme={night ? 'night' : 'paper'}>
      {body(content, audience)}
      <RefreshTriggers />
    </SiteShell>
  );
}
