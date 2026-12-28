import { IndustryTabs } from '@/components/business/IndustryTabs';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { businessHome } from '@/content/copy/business-home';

export function Industries() {
  return (
    <section id="industries" aria-labelledby="industries-h" className="section-pad bg-card">
      <div className="container-hl">
        <SectionHeading id="industries-h" title={businessHome.industries.title} className="mb-10 md:mb-14" />
        <IndustryTabs />
      </div>
    </section>
  );
}
