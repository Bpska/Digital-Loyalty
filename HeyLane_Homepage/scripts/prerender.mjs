import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const projectRoot = process.cwd();
const distRoot = path.join(projectRoot, 'dist');
const template = await readFile(path.join(distRoot, 'index.html'), 'utf8');
const metadata = JSON.parse(await readFile(path.join(projectRoot, 'src', 'content', 'page-metadata.json'), 'utf8'));
const { render } = await import(pathToFileURL(path.join(projectRoot, 'dist-ssr', 'entry-server.js')).href);

const escapeHtml = value => value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const serializeJsonLd = value => JSON.stringify(value).replace(/</g, '\\u003c');
const replaceMeta = (html, attribute, key, value) => html.replace(new RegExp(`(<meta ${attribute}="${key}" content=")[^"]*(" />)`), `$1${escapeHtml(value)}$2`);

function schemaFor(page) {
  const graph = [];
  if (page.path === '/') {
    graph.push(
      {'@type':'Organization','@id':'https://heylane.in/#organization',name:'HeyLane',url:'https://heylane.in/',logo:{'@type':'ImageObject',url:'https://heylane.in/assets/brand/HeyLane-Master.svg'}},
      {'@type':'WebSite','@id':'https://heylane.in/#website',url:'https://heylane.in/',name:'HeyLane',publisher:{'@id':'https://heylane.in/#organization'},inLanguage:'en-IN'},
    );
  }
  graph.push({'@type':'WebPage','@id':`${page.canonical}#webpage`,url:page.canonical,name:page.title,description:page.description,inLanguage:'en-IN'});
  if (page.path !== '/' && page.path !== '/get-started') {
    const parts=page.path.split('/').filter(Boolean); let current='';
    graph.push({'@type':'BreadcrumbList','@id':`${page.canonical}#breadcrumb`,itemListElement:[
      {'@type':'ListItem',position:1,name:'Home',item:'https://heylane.in/'},
      ...parts.map((part,index)=>{current+=`/${part}`;return {'@type':'ListItem',position:index+2,name:index===parts.length-1?page.h1:part.replaceAll('-',' '),item:`https://heylane.in${current}`}})
    ]});
  }
  return {'@context':'https://schema.org','@graph':graph};
}

function documentFor(page) {
  let html=template.replace('<div id="root"></div>', `<div id="root">${render(page.path)}</div>`);
  html=html.replace(/<title>[^<]*<\/title>/,`<title>${escapeHtml(page.title)}</title>`);
  html=html.replace(/<link rel="canonical" href="[^"]+" \/>/,`<link rel="canonical" href="${page.canonical}" />`);
  html=replaceMeta(html,'name','description',page.description);
  html=replaceMeta(html,'name','robots',page.robots);
  html=replaceMeta(html,'property','og:title',page.title);
  html=replaceMeta(html,'property','og:description',page.description);
  html=replaceMeta(html,'property','og:url',page.canonical);
  html=replaceMeta(html,'name','twitter:title',page.title);
  html=replaceMeta(html,'name','twitter:description',page.description);
  html=html.replace(/<script type="application\/ld\+json">.*?<\/script>/,`<script type="application/ld+json">${serializeJsonLd(schemaFor(page))}</script>`);
  return html;
}

for (const page of metadata) {
  const directory=page.path==='/'?distRoot:path.join(distRoot,...page.path.split('/').filter(Boolean));
  await mkdir(directory,{recursive:true});
  await writeFile(path.join(directory,'index.html'),documentFor(page),'utf8');
}

const sitemapPages=metadata.filter(page=>page.sitemap);
const sitemap=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapPages.map(page=>`  <url><loc>${page.canonical}</loc></url>`).join('\n')}\n</urlset>\n`;
await writeFile(path.join(distRoot,'sitemap.xml'),sitemap,'utf8');
