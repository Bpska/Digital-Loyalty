import Link from '@/components/ui/Link';
import { Logo } from '@/components/brand/Logo';
import { businessLogin, footerBase, footerColumns, footerTagline } from '@/content/navigation';
import { siteHref, type Audience } from '@/lib/site';

export function Footer({ audience }: { audience: Audience }) {
  const isBusiness = audience === 'business';
  return (
    <footer className="bg-ink pt-18 pb-10 text-[15px] text-white/72" data-header-theme="night">
      <div className="container-hl grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-[1.6fr_repeat(3,1fr)] md:gap-10">
        <div className="col-span-2 md:col-span-1">
          <Logo variant={isBusiness ? 'business-reverse' : 'wordmark-reverse'} {...(isBusiness ? { height: 56 } : { capHeight: 34 })} />
          <p className="mt-5 max-w-[30ch]">{footerTagline}</p>
        </div>
        {footerColumns.map((col) => (
          <div key={col.title}>
            <h2 className="mb-3.5 font-sans text-[15px] font-semibold text-white">{col.title}</h2>
            <ul className="grid gap-1">
              {(isBusiness && col.title === 'Company' ? [...col.links, businessLogin] : col.links).map((l) => (
                <li key={l.label}>
                  <Link href={siteHref(l.audience ?? audience, l.href)} className="inline-flex min-h-11 items-center hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="col-span-2 mt-4 flex flex-col gap-2 border-t border-white/12 pt-6 text-sm text-white/60 sm:flex-row sm:justify-between md:col-span-4">
          <span>{footerBase.copyright}</span>
          <span>{footerBase.note}</span>
        </div>
      </div>
    </footer>
  );
}
