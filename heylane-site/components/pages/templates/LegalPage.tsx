import type { LegalPageContent } from '@/content/pages/types';
import { pageH1 } from '../links';

/**
 * LegalPage (both sites): plain long-form text in a narrow column. No demo on purpose (a legal
 * page shows no product UI). Headings are h2, paragraphs and bullet lists come from the content file.
 */
export function LegalPage({ content }: { content: LegalPageContent }) {
  return (
    <section aria-labelledby="legal-h" className="bg-paper pt-[calc(var(--header-h)+48px)] pb-24 md:pb-32">
      <div className="container-hl max-w-[760px]">
        <h1 id="legal-h" className={pageH1}>
          {content.hero.h1}
        </h1>
        <p className="mt-6 text-lead text-ink-2">{content.hero.lead}</p>
        {content.updated && <p className="mt-3 text-sm text-ink-3">{content.updated}</p>}
        <div className="mt-14 grid gap-12">
          {content.sections.map((s) => (
            <section key={s.heading} aria-label={s.heading}>
              <h2 className="font-display text-[26px] leading-tight font-semibold tracking-[-0.02em]">{s.heading}</h2>
              {s.paragraphs?.map((p) => (
                <p key={p} className="mt-4 text-ink-2">
                  {p}
                </p>
              ))}
              {s.list && (
                <ul className="mt-4 grid list-disc gap-2 pl-6 text-ink-2 marker:text-emerald">
                  {s.list.map((li) => (
                    <li key={li}>{li}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
