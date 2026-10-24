import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import config from './config/launch-config.json';
import content from './content/pages.json';
import { ProductPreview, ResponsiveIllustration } from './components/ResponsiveIllustration.jsx';

const home = content.pages.find(page => page.id === 'home');
const section = id => home.sections.find(item => item.id === id);
const summary = section('summary');
const featureSection = section('features');
const inboxSection = section('customer-inbox');
const journeySection = section('billing-to-loyalty');
const industrySection = section('industries');
const availabilitySection = section('availability');
const setupSection = section('getting-started');
const closingSection = section('closing');
function OfficialIcon({ name, className = 'inline-icon', ...props }) { return <svg className={className} aria-hidden="true" {...props}><use href={`/assets/icons/sprite.svg#icon-${name}`} /></svg>; }
function ArrowRight(props) { return <OfficialIcon name="arrow" {...props} />; }
function ChevronDown(props) { return <OfficialIcon name="chevron" {...props} />; }
function Menu(props) { return <OfficialIcon name="menu" {...props} />; }
function X(props) { return <OfficialIcon name="close" {...props} />; }

function Icon({ name }) { return <OfficialIcon name={name} className="hl-icon" />; }
function Arrow() { return <ArrowRight aria-hidden="true" size={18} />; }
export default function LandingPage() {
  const [menuOpen,setMenuOpen] = useState(false);
  const [activeFaq,setActiveFaq] = useState(null);
  const menuButton = useRef(null);
  const liveCities = config.confirmed_cities.filter(c => c.verified && c.status === 'live');
  const demoUrl = '/book-demo';
  const startUrl = config.business_signup_url || '/book-demo?intent=onboarding';
  const loginUrl = config.business_login_url;

  useEffect(() => {
    if (!menuOpen) return;
    const keydown = event => {
      if (event.key === 'Escape') { setMenuOpen(false); menuButton.current?.focus(); }
      if (event.key === 'Tab') {
        const nodes = document.querySelectorAll('#mobile-menu a, #mobile-menu button');
        if (!nodes.length) return;
        const first=nodes[0], last=nodes[nodes.length-1];
        if (event.shiftKey && document.activeElement===first) { event.preventDefault(); last.focus(); }
        if (!event.shiftKey && document.activeElement===last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown',keydown);
    return () => document.removeEventListener('keydown',keydown);
  },[menuOpen]);

  return <div className="page">
    <a className="skip-link" href="#main">Skip to main content</a>
    <header className="header">
      <div className="hl-container header-inner">
        <a className="hl-brand" href="/" aria-label="HeyLane Business home">
          <img className="hl-brand__wordmark" src="/assets/brand/HeyLane-Master.svg" alt="" />
        </a>
        <nav className="desktop-nav" aria-label="Primary"><a href="/platform">Platform</a><a href="#industries">Industries</a><a href="/platform/customer-inbox">Customer inbox</a><a href="/about">About</a></nav>
        <div className="desktop-actions"><a href={demoUrl}>Book a demo</a>{loginUrl&&<Link to={loginUrl}>Business login</Link>}<Link className="hl-button hl-button--primary" to={startUrl}>Get started <Arrow /></Link></div>
        <button ref={menuButton} className="menu-trigger" type="button" aria-label={menuOpen?'Close menu':'Open menu'} aria-expanded={menuOpen} aria-controls="mobile-menu" onClick={() => setMenuOpen(v=>!v)}>{menuOpen?<X/>:<Menu/>}<span>Menu</span></button>
      </div>
      {menuOpen && <div className="menu-backdrop" onMouseDown={e => e.target===e.currentTarget && setMenuOpen(false)}><nav id="mobile-menu" className="mobile-menu" aria-label="Mobile navigation"><a href="/platform">Platform</a><a href="#industries" onClick={()=>setMenuOpen(false)}>Industries</a><a href="/platform/customer-inbox">Customer inbox</a><a href="/about">About</a><a href={demoUrl}>Book a demo</a>{loginUrl&&<Link to={loginUrl} onClick={()=>setMenuOpen(false)}>Business login</Link>}<Link className="hl-button hl-button--primary" to={startUrl} onClick={()=>setMenuOpen(false)}>Get started <Arrow /></Link></nav></div>}
    </header>
    <main id="main">
      <section className="hl-section hero">
        <div className="hl-container home-hero">
          <div className="home-hero__copy">
            <p className="home-eyebrow"><span />Business tools and customer relationships</p>
            <h1 className="hl-h1">{home.h1}</h1>
            <p className="hl-lead">{home.hero_body}</p>
            <div className="hl-actions"><Link className="hl-button hl-button--primary" to={startUrl}>{home.primary_cta.label} <Arrow /></Link><a className="hl-button hl-button--secondary" href={demoUrl}>{home.secondary_cta.label}</a></div>
            <ul className="home-hero__points" aria-label="HeyLane highlights"><li><Icon name="check"/>One connected workspace</li><li><Icon name="check"/>Built for local business</li></ul>
          </div>
          <div className="hl-hero-art home-hero__visual"><ResponsiveIllustration route="/" alt="" priority className="hero-art" /></div>
        </div>
      </section>

      <nav className="quick-paths-wrap" aria-label="Explore core HeyLane tools"><div className="hl-container quick-paths"><span>Explore HeyLane</span><a href="/platform#billing"><Icon name="billing"/>Billing</a><a href="/platform#inventory"><Icon name="stock"/>Stock</a><a href="/platform/customer-inbox"><Icon name="inbox"/>Customer inbox</a><a href="/platform#loyalty"><Icon name="loyalty"/>Loyalty</a></div></nav>

      <section id="summary" className="hl-section summary"><div className="hl-container"><div className="section-heading centered"><p className="section-kicker">One connected lane</p><h2 className="hl-h2">{summary.title}</h2><p>{summary.body}</p></div><div className="stats">{summary.items.map(item=><div key={item.label}><strong>{item.value}</strong><span>{item.label}</span></div>)}</div></div></section>

      <section id="features" className="hl-section"><div className="hl-container"><div className="section-heading"><p className="section-kicker">The HeyLane platform</p><h2 className="hl-h2">{featureSection.title}</h2><p>{featureSection.body}</p></div><div className="feature-grid">{featureSection.items.map((item,index)=><a className="hl-card feature-card" href={item.link} key={item.id}><span className="feature-card__number" aria-hidden="true">0{index+1}</span><Icon name={item.icon}/><h3>{item.title}</h3><p>{item.body}</p><span className="feature-card__link" aria-hidden="true">Explore <Arrow /></span></a>)}</div></div></section>

      <section id="customer-inbox" className="hl-section pale-section"><div className="hl-container split inbox-showcase"><div className="inbox-showcase__copy"><p className="section-kicker">Built-in customer connection</p><h2 className="hl-h2">{inboxSection.title}</h2><p className="section-copy">{inboxSection.body}</p><ul className="check-list">{inboxSection.items.map(item=><li key={item}><Icon name="check"/>{item}</li>)}</ul><a className="text-arrow" href={inboxSection.links[0].href}>{inboxSection.links[0].label} <Arrow /></a></div><div className="inbox-showcase__preview"><ProductPreview route="/" name="messaging-pair" alt="Illustrative customer app and HeyLane business inbox conversation" /></div></div></section>

      <section id="billing-to-loyalty" className="hl-section"><div className="hl-container"><div className="section-heading centered"><p className="section-kicker">A connected customer journey</p><h2 className="hl-h2">{journeySection.title}</h2><p>{journeySection.body}</p></div><div className="journey-grid">{journeySection.items.map((item,index)=><article className="journey-card" key={item.title}><div><span>0{index+1}</span><h3>{item.title}</h3><p>{item.body}</p><a className="text-arrow" href={item.href}>{item.title} <Arrow /></a></div><ProductPreview route="/" name={index===0?'billing-compact':'loyalty-card'} alt={`Illustrative HeyLane ${item.preview} view`} /></article>)}</div></div></section>

      <section id="industries" className="hl-section industry-section"><div className="hl-container"><div className="section-heading"><p className="section-kicker">Industry workflows</p><h2 className="hl-h2">{industrySection.title}</h2><p>{industrySection.body}</p></div><div className="industry-grid">{industrySection.items.map(item=><a className="industry-card" href={item.href} key={item.href}><Icon name={item.icon}/><h3>{item.title}</h3><Arrow /></a>)}</div></div></section>

      <section id="availability" className="hl-section"><div className="hl-container availability">{liveCities.length ? <><div><h2 className="hl-h2">{availabilitySection.title}</h2><p>{availabilitySection.body}</p></div><div className="city-list">{liveCities.map(c=><span key={`${c.name}-${c.state}`}><Icon name="location"/>{c.name}, {c.state}</span>)}</div></> : <><div><h2 className="hl-h2">{config.city_empty_state.heading}</h2><p>{config.city_empty_state.body}</p></div><a className="hl-button hl-button--secondary" href={config.city_empty_state.href}>{config.city_empty_state.cta} <Arrow /></a></>}</div></section>

      <section id="getting-started" className="hl-section setup-section"><div className="hl-container"><div className="section-heading centered"><p className="section-kicker">Simple onboarding</p><h2 className="hl-h2">{setupSection.title}</h2><p>{setupSection.body}</p></div><ol className="setup-grid">{setupSection.items.map((item,index)=><li key={item.title}><span>0{index+1}</span><Icon name={['branch','settings','customer'][index]}/><h3>{item.title}</h3><p>{item.body}</p></li>)}</ol></div></section>

      <section className="hl-section faq-section"><div className="hl-container faq-layout"><div><p className="section-kicker">Clear answers</p><h2 className="hl-h2">Frequently asked questions</h2><p>What businesses usually want to know before getting started.</p></div><div className="faq-list">{home.faqs.map((item,i)=><article className="faq-item" key={item.question}><h3><button type="button" aria-expanded={activeFaq===i} aria-controls={`answer-${i}`} onClick={()=>setActiveFaq(activeFaq===i?null:i)}>{item.question}<ChevronDown aria-hidden="true"/></button></h3><div id={`answer-${i}`} hidden={activeFaq!==i}><p>{item.answer}</p></div></article>)}</div></div></section>

      <section id="closing" className="closing hl-inverse"><div className="hl-container"><h2 className="hl-h2">{closingSection.title}</h2><p>{closingSection.body}</p><div className="hl-actions"><Link className="hl-button hl-button--inverse" to={startUrl}>{home.primary_cta.label} <Arrow /></Link><a className="inverse-link" href={demoUrl}>{home.secondary_cta.label}</a></div></div></section>
    </main>
    <footer className="footer"><div className="hl-container footer-grid"><div className="footer-brand"><img src="/assets/brand/HeyLane-Master.svg" alt="HeyLane"/><p>Billing, business tools and customer connections in one shared lane.</p></div><div><strong>Explore</strong><a href="/platform">Platform</a><a href="#industries">Industries</a><a href="/customer-app">Customer app</a></div><div><strong>Company</strong><a href="/about">About</a><a href={demoUrl}>Book a demo</a></div><div><strong>Get started</strong><Link to={startUrl}>Business setup</Link>{loginUrl&&<Link to={loginUrl}>Business login</Link>}</div><p className="footer-note">© {new Date().getFullYear()} HeyLane. Legal links will be published after owner approval.</p></div></footer>
  </div>;
}
