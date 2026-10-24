import React from 'react';
import assetMap from '../content/asset-map.json';

const previewDimensions = {
  batches:[760,460], 'billing-compact':[360,300], billing:[760,460],
  'customer-phone-chat':[280,530], 'customer-phone-discovery':[280,530],
  customers:[760,460], folio:[760,460], housekeeping:[760,460], inbox:[760,460],
  inventory:[760,460], kitchen:[760,460], 'loyalty-card':[360,270], loyalty:[760,460],
  'messaging-pair':[1080,490], reports:[760,460], reservations:[760,460], tables:[760,460], visits:[760,460],
};

export function assetsForRoute(route) {
  const entry = assetMap.pages[route];
  if (!entry) throw new Error(`No v2 artwork mapping registered for ${route}`);
  return entry;
}

export function ResponsiveIllustration({ route, alt = '', priority = false, className = '' }) {
  const entry = assetsForRoute(route);
  return (
    <img
      className={`responsive-illustration hl-art ${className}`.trim()}
      src={`/${entry.hero_svg_faithful}`}
      alt={alt}
      width={entry.width}
      height={entry.height}
      loading={priority ? 'eager' : 'lazy'}
      fetchpriority={priority ? 'high' : 'auto'}
      decoding="async"
    />
  );
}

export function HeroInboxBadge() {
  return <aside className="hl-inbox-badge" aria-label="Example customer conversation"><strong>HeyLane Inbox</strong><p>Do you have this in stock?</p><p className="reply">Yes, available at our store.</p></aside>;
}

export function ProductPreview({ route, name, alt = '' }) {
  const entry = assetsForRoute(route);
  if (!entry.product_previews.includes(name) && !previewDimensions[name]) {
    throw new Error(`Product preview "${name}" is not available for ${route}`);
  }
  const [width, height] = previewDimensions[name] || [760,460];
  return (
    <figure className="product-preview hl-product-figure">
      <img src={`/assets/product-previews/${name}.svg`} width={width} height={height} alt={alt} loading="lazy" decoding="async" />
      <figcaption>Illustrative product view · Sample data</figcaption>
    </figure>
  );
}
