import { StatementText } from '@/components/motion/StatementText';
import { businessHome } from '@/content/copy/business-home';

/** The question: words light up as you read (18% → 100%, scrubbed; the full sentence with reduced motion) */
export function Question() {
  return (
    <section aria-label="The question" className="section-pad bg-paper">
      <div className="container-hl">
        <StatementText text={businessHome.question.text} className="max-w-[22ch] text-ink" />
      </div>
    </section>
  );
}
