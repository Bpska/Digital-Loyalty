'use client';

import Link from '@/components/ui/Link';
import { useEffect, useId, useRef, useState } from 'react';
import { Logo } from '@/components/brand/Logo';
import { buttonClass } from '@/components/ui/Button';
import { useMotion } from '@/components/motion/MotionProvider';
import { headerNav } from '@/content/navigation';
import { ScrollTrigger, useGSAP } from '@/lib/gsap';
import { siteHref, type Audience } from '@/lib/site';
import { cn } from '@/lib/cn';

type HeaderProps = {
  audience: Audience;
  /** Theme at the top of the page, before ScrollTrigger runs. Match the first section. */
  initialTheme?: 'night' | 'paper';
};

/**
 * Site header. 80px desktop, 64px mobile; logo and nav share one vertical centre line.
 * Theme follows the section under it: any element with `data-header-theme="night"` turns the
 * header transparent with reverse artwork (ScrollTrigger toggleClass, no scroll polling).
 * Add `?guides` to the URL to show the 1px centre-line guide.
 */
export function Header({ audience, initialTheme = 'paper' }: HeaderProps) {
  const nav = headerNav[audience];
  const headerRef = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [guides, setGuides] = useState(false);
  const { lenis } = useMotion();
  const menuId = useId();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the URL once after hydration
    setGuides(new URLSearchParams(window.location.search).has('guides'));
  }, []);

  useGSAP(
    () => {
      const header = headerRef.current;
      if (!header) return;
      const half = () => `top+=${header.offsetHeight / 2}`;
      const triggers = Array.from(document.querySelectorAll<HTMLElement>('[data-header-theme="night"]')).map((el) =>
        ScrollTrigger.create({
          trigger: el,
          start: () => `top ${half()}`,
          end: () => `bottom ${half()}`,
          toggleClass: { targets: header, className: 'is-night' },
          invalidateOnRefresh: true,
        }),
      );
      // Solid background once the page has moved
      triggers.push(
        ScrollTrigger.create({
          start: 2,
          end: 'max',
          toggleClass: { targets: header, className: 'is-scrolled' },
        }),
      );
      // Theme is now owned by ScrollTrigger
      header.classList.remove('is-initial-night');
      return () => triggers.forEach((t) => t.kill());
    },
    { scope: headerRef },
  );

  // Menu: lock scroll, move focus in, keep Tab inside the header, close on Escape and give focus back
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    const header = headerRef.current;
    const menu = document.getElementById(menuId);
    const btn = menuBtnRef.current;
    menu?.querySelector<HTMLElement>('a')?.focus();
    const focusables = () =>
      Array.from(header?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []).filter((el) => el.offsetParent !== null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btn?.focus();
        return;
      }
      if (e.key !== 'Tab') return;
      const list = focusables();
      const first = list[0];
      const last = list[list.length - 1];
      if (!first || !last) return;
      const active = document.activeElement;
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      } else if (!header?.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      lenis?.start();
      window.removeEventListener('keydown', onKey);
    };
  }, [open, lenis, menuId]);

  const isBusiness = audience === 'business';

  return (
    <header
      ref={headerRef}
      className={cn('site-header group fixed inset-x-0 top-0 z-50', initialTheme === 'night' && 'is-initial-night is-night')}
    >
      <a href="#main" className={cn(buttonClass('ink', 'sm'), 'skip-link')}>
        Skip to content
      </a>
      <div className="header-bar">
        <div className="container-hl relative flex h-(--header-h) items-center gap-10">
          <Link href={siteHref(audience, '/')} aria-label={nav.homeLabel} className="header-logo relative flex items-center self-center rounded-md">
            {/* Desktop: wordmark at 32px cap height, or the Business lockup at 44px total height */}
            <span className="hidden md:block">
              <Logo variant={isBusiness ? 'business' : 'wordmark'} {...(isBusiness ? { height: 44 } : { capHeight: 32 })} label={null} className="logo-light" />
              <Logo
                variant={isBusiness ? 'business-reverse' : 'wordmark-reverse'}
                {...(isBusiness ? { height: 44 } : { capHeight: 32 })}
                label={null}
                className="logo-dark absolute top-1/2 left-0 -translate-y-1/2"
              />
            </span>
            {/* Mobile: customer shows symbol + wordmark at 26px cap height; business keeps the
                Business lockup (36px total height, about 157px wide) so the site is recognisable */}
            <span className="block md:hidden">
              <Logo variant={isBusiness ? 'business' : 'horizontal'} {...(isBusiness ? { height: 36 } : { capHeight: 26 })} label={null} className="logo-light" />
              <Logo
                variant={isBusiness ? 'business-reverse' : 'horizontal-reverse'}
                {...(isBusiness ? { height: 36 } : { capHeight: 26 })}
                label={null}
                className="logo-dark absolute top-1/2 left-0 -translate-y-1/2"
              />
            </span>
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
            {nav.main.map((l) => (
              <Link key={l.href} href={siteHref(l.audience ?? audience, l.href)} className="header-link link-draw text-[15px] font-medium">
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-5">
            <span className="hidden md:block">
              <Link href={siteHref(nav.switchLink.audience ?? audience, nav.switchLink.href)} className="header-link link-draw text-[15px] font-medium">
                {nav.switchLink.label}
              </Link>
            </span>
            {nav.login && (
              <span className="hidden md:block">
                <Link href={siteHref(audience, nav.login.href)} className="header-link link-draw text-[15px] font-medium">
                  {nav.login.label}
                </Link>
              </span>
            )}
            <span className="hidden sm:block">
              <Link href={siteHref(nav.cta.audience ?? audience, nav.cta.href)} className={cn(
                  buttonClass('emerald', 'sm'),
                  'header-cta',
                  // On night the hero owns the one gold CTA, so the header CTA becomes an outline
                  'group-[.is-night]:bg-transparent group-[.is-night]:text-white group-[.is-night]:shadow-[inset_0_0_0_1.5px_currentColor] group-[.is-night]:hover:bg-white/10',
                )}>
                {nav.cta.label}
              </Link>
            </span>
            <button
              ref={menuBtnRef}
              type="button"
              className="header-menu-btn -mr-2.5 inline-flex size-11 items-center justify-center rounded-full lg:hidden"
              aria-expanded={open}
              aria-controls={menuId}
              aria-label={open ? 'Close menu' : 'Open menu'}
              onClick={() => setOpen((v) => !v)}
            >
              <span aria-hidden className="relative block h-3 w-5">
                <span className={cn('absolute left-0 h-[1.5px] w-5 rounded bg-current transition-transform duration-[var(--dur-hover)]', open ? 'top-1.5 rotate-45' : 'top-0')} />
                <span className={cn('absolute left-0 h-[1.5px] w-5 rounded bg-current transition-transform duration-[var(--dur-hover)]', open ? 'top-1.5 -rotate-45' : 'top-3')} />
              </span>
            </button>
          </div>

          {guides && <span aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-sos" />}
        </div>
      </div>

      <div id={menuId} hidden={!open} className="header-menu border-t border-line bg-paper text-ink lg:hidden" data-lenis-prevent>
        <nav aria-label="Menu" className="container-hl flex flex-col py-4">
          {nav.main.map((l) => (
            <Link
              key={l.href}
              href={siteHref(l.audience ?? audience, l.href)}
              onClick={() => setOpen(false)}
              className="flex min-h-12 items-center border-b border-line text-lg font-medium"
            >
              {l.label}
            </Link>
          ))}
          <Link
            href={siteHref(nav.switchLink.audience ?? audience, nav.switchLink.href)}
            onClick={() => setOpen(false)}
            className="flex min-h-12 items-center text-lg font-medium text-ink-2"
          >
            {nav.switchLink.label}
          </Link>
          {nav.login && (
            <Link href={siteHref(audience, nav.login.href)} onClick={() => setOpen(false)} className="flex min-h-12 items-center text-lg font-medium text-ink-2">
              {nav.login.label}
            </Link>
          )}
          <div className="mt-4 sm:hidden">
            <Link href={siteHref(nav.cta.audience ?? audience, nav.cta.href)} onClick={() => setOpen(false)} className={cn(buttonClass('emerald'), 'w-full')}>
              {nav.cta.label}
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
