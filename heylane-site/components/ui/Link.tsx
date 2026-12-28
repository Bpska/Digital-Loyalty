import type { ComponentPropsWithoutRef } from 'react';

/**
 * Site-wide internal link. A plain anchor on purpose: the sites are static exports served from
 * plain hosting (two roots, two domains), where next/link's prefetch and client-side navigation
 * request per-route RSC payload files that do not survive the split exports. Every navigation is
 * a normal page load, and same-page `#anchor` links keep the browser's native behaviour.
 */
export default function Link({ href, children, ...rest }: Omit<ComponentPropsWithoutRef<'a'>, 'href'> & { href: string }) {
  return (
    <a href={href} {...rest}>
      {children}
    </a>
  );
}
