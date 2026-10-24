import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import MarketingApp from './App.jsx';
import metadata from './content/page-metadata.json';
import tokens from './tokens.css?inline';
import styles from './styles.css?inline';

export default function MarketingSite({ path }) {
  const hostRef = useRef(null);
  const [mountNode, setMountNode] = useState(null);

  useEffect(() => {
    const page = metadata.find(item => item.path === path);
    if (!page) return;
    const setMeta = (selector, attribute, value) => {
      let element = document.head.querySelector(selector);
      if (!element) {
        element = document.createElement(selector.startsWith('link') ? 'link' : 'meta');
        document.head.appendChild(element);
      }
      Object.entries(attribute).forEach(([name, content]) => element.setAttribute(name, content));
      element.setAttribute('content', value);
    };
    document.title = page.title;
    setMeta('meta[name="description"]', { name: 'description' }, page.description);
    setMeta('meta[name="robots"]', { name: 'robots' }, page.robots);
    setMeta('meta[property="og:title"]', { property: 'og:title' }, page.title);
    setMeta('meta[property="og:description"]', { property: 'og:description' }, page.description);
    setMeta('meta[property="og:image"]', { property: 'og:image' }, new URL(page.og_image, page.canonical).href);
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
    canonical.href = page.canonical;
  }, [path]);

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let shadow = host.shadowRoot;
    let mount;
    if (!shadow) {
      shadow = host.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      style.textContent = `${tokens.replaceAll(':root', ':host')}\n:host{display:block;min-width:320px;background:var(--hl-canvas);color:var(--hl-text);font-family:var(--hl-font);font-size:1rem;line-height:1.6}.marketing-root{min-height:100vh;background:var(--hl-canvas)}\n${styles}`;
      mount = document.createElement('div');
      mount.className = 'marketing-root';
      shadow.append(style, mount);
    } else {
      mount = shadow.querySelector('.marketing-root');
      if (!mount) {
        mount = document.createElement('div');
        mount.className = 'marketing-root';
        shadow.append(mount);
      }
    }
    setMountNode(mount);
  }, []);

  return (
    <div ref={hostRef} style={{ display: 'block', minHeight: '100vh', background: '#FAF8F2' }}>
      {mountNode ? createPortal(<MarketingApp initialPath={path} />, mountNode) : null}
    </div>
  );
}
