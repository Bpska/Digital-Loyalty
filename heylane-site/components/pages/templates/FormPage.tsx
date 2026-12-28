import { ContentForm } from '@/components/forms/ContentForm';
import type { FormPageContent } from '@/content/pages/types';
import type { Audience } from '@/lib/site';
import { Blocks } from '../Blocks';
import { PageHero } from '../PageHero';

/**
 * FormPage (both sites): an enquiry form from its content (fields, messages, endpoint), a short
 * "what to tell us" list beside it, then blocks.
 */
export function FormPage({ content, audience }: { content: FormPageContent; audience: Audience }) {
  return (
    <>
      <PageHero hero={content.hero} audience={audience} tight />
      <section aria-label={content.form.title} className="bg-paper pb-20 md:pb-28">
        <div className="container-hl grid items-start gap-10 md:grid-cols-[1.15fr_0.85fr] md:gap-16">
          <div className="rounded-card-lg bg-card p-7 md:p-10">
            <ContentForm form={content.form} audience={audience} />
          </div>
          <aside aria-label={content.aside.title} className="md:pt-4">
            <h2 className="font-display text-[26px] leading-tight font-semibold tracking-[-0.02em]">{content.aside.title}</h2>
            <ol className="mt-6">
              {content.aside.items.map((t, i) => (
                <li key={t} className="flex gap-4 border-t border-line py-5">
                  <span aria-hidden className="font-display text-[15px] font-semibold text-emerald-deep nums">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="text-ink-2">{t}</span>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </section>
      <Blocks blocks={content.blocks} audience={audience} start="card" />
    </>
  );
}
