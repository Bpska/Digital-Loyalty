import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import config from './config/launch-config.json';
import forms from './content/forms.json';
import { ProductPreview, ResponsiveIllustration, assetsForRoute } from './components/ResponsiveIllustration.jsx';

const productLabels = {
  billing:'billing', customers:'customer profiles', inbox:'business inbox', inventory:'inventory',
  loyalty:'loyalty', reports:'reports', batches:'batch and expiry', folio:'guest folio',
  housekeeping:'housekeeping', kitchen:'kitchen orders', reservations:'reservations',
  tables:'restaurant tables', visits:'clinic visits',
};
const iconFor = value => value?.icon || 'check';
const startUrl = config.business_signup_url || '/book-demo?intent=onboarding';
function RegistrationLink({ className, children }) { return <Link className={className} to={startUrl}>{children}</Link>; }
function BusinessLoginLink({ className, children }) { return <Link className={className} to={config.business_login_url}>{children}</Link>; }
function OfficialIcon({ name, className = 'inline-icon' }) { return <svg className={className} aria-hidden="true"><use href={`/assets/icons/sprite.svg#icon-${name}`} /></svg>; }
function ArrowRight() { return <OfficialIcon name="arrow" />; }
function ChevronDown() { return <OfficialIcon name="chevron" />; }

function Header() {
  return <header className="header"><div className="hl-container header-inner"><a className="hl-brand" href="/" aria-label="HeyLane Business home"><img className="hl-brand__wordmark" src="/assets/brand/HeyLane-Master.svg" alt="" /></a><nav className="route-nav" aria-label="Primary"><a href="/platform">Platform</a><a href="/industries">Industries</a><a href="/customer-app">Customer app</a><a href="/about">Company</a><a href="/book-demo">Book a demo</a>{config.business_login_url&&<BusinessLoginLink>Business login</BusinessLoginLink>}<RegistrationLink className="hl-button hl-button--primary">Get started</RegistrationLink></nav></div></header>;
}
function Footer() {
  return <footer className="footer"><div className="hl-container footer-grid"><div className="footer-brand"><img src="/assets/brand/HeyLane-Master.svg" alt="HeyLane" /><p>Billing, business tools and customer connections in one shared lane.</p></div><div><strong>Platform</strong><a href="/platform#billing">Billing</a><a href="/platform#inventory">Inventory</a><a href="/platform#loyalty">Loyalty</a><a href="/platform/customer-inbox">Customer inbox</a></div><div><strong>Industries</strong><a href="/industries/grocery-kirana">Grocery & Kirana</a><a href="/industries/retail">Retail</a><a href="/industries/restaurants">Restaurants</a><a href="/industries">View all industries</a></div><div><strong>Company</strong><a href="/about">About</a><a href="/customer-app">Customer app</a><a href="/book-demo">Book a demo</a></div><p className="footer-note">© {new Date().getFullYear()} HeyLane. Privacy and Terms will be published after owner approval.</p></div></footer>;
}
function Crumbs({ page }) {
  const parts=page.path.split('/').filter(Boolean); let url='';
  return <nav className="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a>{parts.map((part,index)=>{url+=`/${part}`; const last=index===parts.length-1; const label=last?page.h1:part.replaceAll('-',' '); return <React.Fragment key={url}><span aria-hidden="true">/</span>{last?<span aria-current="page">{label}</span>:<a href={url}>{label}</a>}</React.Fragment>})}</nav>;
}
function DemoForm() {
  const spec=forms.demo; const [values,setValues]=useState({}); const [errors,setErrors]=useState({}); const [status,setStatus]=useState('idle'); const [intent,setIntent]=useState('');
  const endpoint=config.demo_endpoint;
  useEffect(()=>{const value=new URLSearchParams(window.location.search).get('intent');if(['city-interest','onboarding'].includes(value))setIntent(value)},[]);
  const update=e=>setValues(v=>({...v,[e.target.name]:e.target.type==='checkbox'?e.target.checked:e.target.value}));
  async function submit(e){
    e.preventDefault(); const next={};
    spec.fields.filter(f=>f.required).forEach(f=>{if(!values[f.name]?.trim())next[f.name]=`${f.label} is required.`});
    if(values.email && !/^\S+@\S+\.\S+$/.test(values.email))next.email='Enter a valid email address.';
    const limits={full_name:100,business_name:140,email:254,phone:40,city:100,message:2000};
    Object.entries(limits).forEach(([name,max])=>{if(values[name]?.length>max)next[name]=`${spec.fields.find(field=>field.name===name)?.label||name} must be ${max} characters or fewer.`});
    if(values.business_type&&!spec.business_types.some(type=>type.value===values.business_type))next.business_type='Select a valid business type.';
    if(values.locations&&!spec.location_options.includes(values.locations))next.locations='Select a valid number of locations.';
    if(!values.consent)next.consent='You must agree to be contacted about this enquiry.';
    setErrors(next); if(Object.keys(next).length||!endpoint)return;
    setStatus('sending');
    const payload={full_name:values.full_name.trim(),business_name:values.business_name.trim(),email:values.email.trim(),phone:values.phone?.trim()||'',business_type:values.business_type,city:values.city.trim(),locations:values.locations||'',message:values.message?.trim()||'',intent:intent||'demo',contact_consent:true,consent_copy_version:'website-v1.0'};
    try{const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});if(response.status===422){const body=await response.json();setErrors(body.errors||{});setStatus('idle');return}if(!response.ok)throw new Error();setStatus('success')}catch{setStatus('error')}
  }
  if(status==='success')return <div className="form-status" role="status"><h2>{spec.success_heading}</h2><p>{spec.success_body}</p></div>;
  return <form className="demo-form" onSubmit={submit} noValidate><input type="hidden" name="intent" value="" />{spec.fields.map(field=><div className="hl-field" key={field.name}><label htmlFor={field.name}>{field.label}{field.required?' *':' (optional)'}</label>{field.type==='select'?<select id={field.name} name={field.name} value={values[field.name]||''} onChange={update} aria-invalid={!!errors[field.name]}><option value="">Select an option</option>{(field.name==='business_type'?spec.business_types:spec.location_options.map(value=>({value,label:value}))).map(option=><option value={option.value} key={option.value}>{option.label}</option>)}</select>:field.type==='textarea'?<textarea id={field.name} name={field.name} rows="5" value={values[field.name]||''} onChange={update} />:<input id={field.name} name={field.name} type={field.type} value={values[field.name]||''} onChange={update} aria-invalid={!!errors[field.name]} />}{errors[field.name]&&<span className="hl-error" role="alert">{errors[field.name]}</span>}</div>)}<div className="consent"><input id="consent" name="consent" type="checkbox" checked={!!values.consent} onChange={update}/><label htmlFor="consent">{spec.consent.copy}</label></div>{errors.consent&&<p className="hl-error" role="alert">{errors.consent}</p>}{!endpoint&&<p className="integration-notice" role="status">Demo requests are not accepting submissions yet. The product team must connect and verify the enquiry endpoint and approved Privacy Policy before launch.</p>}{status==='error'&&<p className="hl-error" role="alert">{spec.error_copy}</p>}<button className="hl-button hl-button--primary" disabled={!endpoint||status==='sending'}>{status==='sending'?spec.inflight_copy:spec.submit_label}</button></form>;
}
function RenderItem({ item, route }) {
  if(typeof item==='string')return <li><img className="hl-icon" src="/assets/icons/check.svg" alt="" />{item}</li>;
  return <article className="content-card"><img className="hl-icon" src={`/assets/icons/${iconFor(item)}.svg`} alt="" /><h3>{item.title||item.label}</h3>{item.body&&<p>{item.body}</p>}{item.href&&<a href={item.href}>Explore <ArrowRight /></a>}</article>;
}
export default function MarketingPage({ page }) {
  const [faq,setFaq]=useState(null); const map=assetsForRoute(page.path);
  return <div className="page"><a className="skip-link" href="#main">Skip to main content</a><Header/><main id="main"><section className="route-hero hl-section"><div className="hl-container"><Crumbs page={page}/><div className="hl-hero"><div><h1 className="hl-h1">{page.h1}</h1><p className="hl-lead">{page.hero_body}</p><div className="hl-actions">{page.primary_cta.href==='/get-started'?<RegistrationLink className="hl-button hl-button--primary">{page.primary_cta.label}<ArrowRight /></RegistrationLink>:<a className="hl-button hl-button--primary" href={page.primary_cta.href}>{page.primary_cta.label}<ArrowRight /></a>}{page.secondary_cta&&<a className="hl-button hl-button--secondary" href={page.secondary_cta.href}>{page.secondary_cta.label}</a>}</div></div><ResponsiveIllustration route={page.path} alt="" priority /></div></div></section>
    {page.sections.map((section,index)=><section id={section.id} className={`hl-section route-section ${index%2?'tinted':''}`} key={section.id}><div className="hl-container section-route-grid"><div><h2 className="hl-h2">{section.title}</h2><p className="section-copy">{section.body}</p>{section.links?.map(link=>link.href==='/get-started'?<RegistrationLink className="text-arrow" key={link.href}>{link.label}<ArrowRight /></RegistrationLink>:<a className="text-arrow" href={link.href} key={link.href}>{link.label}<ArrowRight /></a>)}</div>{page.id==='book-demo'&&section.id==='demo-form'?<DemoForm/>:section.preview?<ProductPreview route={page.path} name={section.preview} alt={`Synthetic sample of the HeyLane ${productLabels[section.preview]} interface`}/>:section.items?.length?<div className="route-items">{section.items.map((item,i)=><RenderItem item={item} route={page.path} key={typeof item==='string'?item:item.title||i}/>)}</div>:null}</div></section>)}
    {page.faqs?.length>0&&<section className="hl-section"><div className="hl-container faq-layout"><h2 className="hl-h2">Frequently asked questions</h2><div className="faq-list">{page.faqs.map((item,i)=><article className="faq-item" key={item.question}><h3><button type="button" aria-expanded={faq===i} onClick={()=>setFaq(faq===i?null:i)}>{item.question}<ChevronDown/></button></h3><div hidden={faq!==i}><p>{item.answer}</p></div></article>)}</div></div></section>}</main><Footer/></div>;
}
