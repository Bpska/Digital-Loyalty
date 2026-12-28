import { customerHome } from '@/content/copy/customer-home';
import { CategoryList } from './CategoryList';

const { places } = customerHome;

/** "Seven kinds of places. One app" */
export function Places() {
  return (
    <section id="places" data-header-theme="night" aria-labelledby="places-h" className="section-pad relative bg-night text-white">
      <div className="container-hl">
        <div className="mb-14 flex flex-col gap-6 md:mb-16 md:flex-row md:items-end md:justify-between md:gap-10">
          <h2 id="places-h" className="max-w-[14ch] font-display text-h2 font-semibold">
            {places.title}
          </h2>
          <p className="max-w-[38ch] text-lead text-white/72">
            <span className="hover-only-inline">{places.lead}</span>
            <span className="touch-only-inline">{places.leadTouch}</span>
          </p>
        </div>
        <CategoryList />
      </div>
    </section>
  );
}
