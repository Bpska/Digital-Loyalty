import Link from '@/components/ui/Link';
import { Photo } from '@/components/ui/Photo';
import { categories, type CategorySlug } from '@/content/categories';
import { categoryPhoto, industryPhoto } from '@/content/images';
import { siteHref, type Audience } from '@/lib/site';
import { pageH2 } from './links';

/**
 * A row of sibling category links with their photo: "More places in your neighbourhood" on the
 * customer site, "Tools for other businesses" on the business site. Names come from content/categories.ts;
 * the page's `related` block chooses which ones and the heading.
 */
export function CategoryTiles({ title, slugs, audience }: { title: string; slugs: CategorySlug[]; audience: Audience }) {
  const business = audience === 'business';
  const base = business ? '/industries/' : '/discover/';
  const items = slugs.map((s) => categories.find((c) => c.slug === s)).filter((c) => !!c);
  return (
    <section aria-labelledby="related-h" className="bg-paper py-20 md:py-28">
      <div className="container-hl">
        <h2 id="related-h" className={pageH2}>
          {title}
        </h2>
        <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-8 md:mt-14 md:grid-cols-3 md:gap-x-6 md:gap-y-10">
          {items.map((c) => (
            <li key={c.slug}>
              <Link href={siteHref(audience, `${base}${c.slug}/`)} className="group block rounded-card">
                <Photo
                  k={business ? industryPhoto(c.slug) : categoryPhoto(c.slug)}
                  sizes="(min-width: 960px) 420px, 50vw"
                  className="aspect-[3/2] rounded-card bg-card [&_img]:transition-transform [&_img]:duration-[var(--dur-tab)] [&_img]:ease-[var(--ease-expo-out)] group-hover:[&_img]:scale-[1.03]"
                />
                <b className="link-draw mt-4 inline-block pb-0.5 font-display text-[20px] leading-tight font-semibold tracking-[-0.015em]">{c.name}</b>
                <span className="mt-1 block text-ink-2">{business ? c.businessLine : c.line}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
