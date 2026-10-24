import React from 'react';
import LandingPage from './LandingPage.jsx';
import MarketingPage from './MarketingPage.jsx';
import content from './content/pages.json';

export default function App({ initialPath }) {
  const path = (initialPath || window.location.pathname).replace(/\/$/, '') || '/';
  if (path === '/') return <LandingPage />;
  const page = content.pages.find(item => item.path === path);
  if (page) return <MarketingPage page={page} />;
  return <main className="not-found"><img src="/assets/brand/HeyLane-Master.svg" alt="HeyLane" /><h1>That page is not on this lane.</h1><p>Return to the homepage to explore HeyLane for your business.</p><a className="hl-button hl-button--primary" href="/">Return home</a></main>;
}
