import { Logo } from '@/components/brand/Logo';
import { StatementText } from '@/components/motion/StatementText';
import { customerHome } from '@/content/copy/customer-home';

const { manifesto } = customerHome;

/** The manifesto: words light up as you read. The pin flies over this section on its way to the map. */
export function Manifesto() {
  return (
    <section aria-label="Why HeyLane" className="section-pad bg-paper">
      <div className="container-hl">
        {/* data-flight-avoid: the pin's travel path stays right of this column (HowItWorks → measure) */}
        <div data-flight-avoid className="w-fit max-w-full">
          <StatementText text={manifesto.text} className="max-w-[21ch] text-ink" />
          <p className="mt-12 flex flex-wrap items-center gap-x-4 gap-y-2 text-lg font-medium text-ink-2">
            <Logo variant="wordmark" capHeight={22} />
            <span>{manifesto.signoff}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
