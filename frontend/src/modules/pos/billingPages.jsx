import React, { useState } from 'react';

// The three screens behind the Tables / Takeaway / History switch. Their code is fetched as soon
// as any of them is open, so moving to another shows it at once with no loading screen.
function preloadable(load) {
  let Loaded = null;
  let request = null;
  const fetch = () => {
    request ??= load().then((module) => { Loaded = module.default; return module; }).catch((error) => { request = null; throw error; });
    return request;
  };
  const Lazy = React.lazy(fetch);
  function Page(props) {
    // Chosen once per visit: swapping components later would remount the page.
    const [Chosen] = useState(() => Loaded ?? Lazy);
    return <Chosen {...props} />;
  }
  Page.preload = () => fetch().catch(() => {});
  return Page;
}

export const TableBillingPage = preloadable(() => import('./pages/TableBillingPage.jsx'));
export const ItemBillingPage = preloadable(() => import('./pages/ItemBillingPage.jsx'));
export const PosBillHistoryPage = preloadable(() => import('./pages/PosBillHistoryPage.jsx'));

export function preloadBillingPages() {
  [TableBillingPage, ItemBillingPage, PosBillHistoryPage].forEach((page) => page.preload());
}
