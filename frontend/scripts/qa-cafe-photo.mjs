import {createServer} from '../node_modules/vite/dist/node/index.js';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import path from 'node:path';
const root=path.resolve('frontend');process.chdir(root);
await mkdir('.local',{recursive:true});
await writeFile('.local/cafe-photo-qa.html','<html><body><div id="root"></div><script type="module" src="/./.local/cafe-photo-qa.jsx"></script></body></html>');
await writeFile('.local/cafe-photo-qa.jsx',await readFile('scripts/fixtures/cafe-photo-fixture.jsx','utf8'));
const images=new Map();
const server=await createServer({root,logLevel:'error',plugins:[{
 name:'isolated-cafe-photo-qa',enforce:'pre',
 resolveId(source){if(source==='../components/StorefrontAppPreview')return '\0qa-preview';},
 load(id){if(id==='\0qa-preview')return 'export default function Preview(){return null;}';},
 configureServer(server){server.middlewares.use(async(req,res,next)=>{
  if(req.url==='/__qa/upload'){
   let raw='';for await(const chunk of req)raw+=chunk;
   const body=JSON.parse(raw);const url=`http://127.0.0.1:5186/__qa/image/${images.size+1}.jpg`;
   images.set(new URL(url).pathname,Buffer.from(body.dataUrl.split(',')[1],'base64'));
   res.setHeader('Content-Type','application/json');res.end(JSON.stringify({url,kind:'IMAGE'}));return;
  }
  if(images.has(req.url)){res.setHeader('Content-Type','image/jpeg');res.end(images.get(req.url));return;}
  next();
 });}
}],server:{host:'127.0.0.1',port:5186,strictPort:true}});
await server.listen();
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=9236',`--user-data-dir=${path.resolve('../tmp/cafe-photo-chrome-qa')}`,'about:blank'],{windowsHide:true,stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));let ws;
try{
 let tabs;for(let i=0;i<50;i++){try{tabs=await(await fetch('http://127.0.0.1:9236/json')).json();break;}catch{await delay(200);}}
 if(!tabs)throw Error('Browser did not start');
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 let seq=0;const pending=new Map();const errors=[];
 ws.addEventListener('message',e=>{const msg=JSON.parse(e.data);if(msg.id){const p=pending.get(msg.id);pending.delete(msg.id);msg.error?p.reject(Error(JSON.stringify(msg.error))):p.resolve(msg.result);}if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.text);});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 const assert=(ok,label)=>{if(!ok)throw Error(label);console.log('PASS '+label);};
 const wait=async(expr,label)=>{for(let i=0;i<120;i++){if(await evaluate(expr))return;await delay(100);}throw Error('Timed out '+label);};
 const navigate=async mode=>{await send('Page.navigate',{url:'http://127.0.0.1:5186/.local/cafe-photo-qa.html?mode='+mode});await wait('!!window.qa && !!document.querySelector("input[type=file]")','editor ready');};
 await send('Runtime.enable');await send('Page.enable');
 await navigate('CAFE');await evaluate('localStorage.removeItem("cafe-photo-qa-CAFE")');await navigate('CAFE');
 assert(await evaluate(`document.body.textContent.includes('Café Photo') && !!document.querySelector('input[aria-label="Upload café photo"]')`),'Café Photo label and accessible upload field');
 for(const color of ['red','blue']){
  await evaluate(`(async()=>{const canvas=document.createElement('canvas');canvas.width=2400;canvas.height=1200;const ctx=canvas.getContext('2d');ctx.fillStyle=${JSON.stringify(color)};ctx.fillRect(0,0,2400,1200);const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));const transfer=new DataTransfer();transfer.items.add(new File([blob],'dummy-${color}.png',{type:'image/png'}));const input=document.querySelector('input[aria-label="Upload café photo"]');input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await wait(`window.qa.uploads.length>0 && !!document.querySelector('img[alt="Café Photo"]')?.src.includes('/__qa/image/')`,'upload');
  const photo=await evaluate(`document.querySelector('img[alt="Café Photo"]').src`);
  assert(await evaluate('window.qa.uploads.at(-1).purpose==="cafe-photo"'),'strict café upload purpose '+color);
  await wait(`document.querySelector('img[alt="Café Photo"]').naturalWidth===1200`,'resized image');
  assert(await evaluate(`(()=>{const img=document.querySelector('img[alt="Café Photo"]');return img.naturalHeight===600&&getComputedStyle(img).objectFit==='cover';})()`),'2400x1200 upload resized to 1200x600 with aspect ratio intact '+color);
  await evaluate('[...document.querySelectorAll("button")].find(el=>el.textContent.trim()==="Save Changes").click()');
  await wait('window.qa.patches.length>0','publish');
  assert(await evaluate('window.qa.branch().metadata.logoUrl.endsWith("salon_interior_illustration.png") && window.qa.branch().metadata.coverPhotos.length===1'),'existing cover and logo preserved '+color);
  await navigate('CAFE');
  await wait(`document.querySelector('img[alt="Café Photo"]')?.src===${JSON.stringify(photo)}`,'reopen saved image');
  assert(true,'saved '+color+' photo restored after editor reload');
 }
 await navigate('SALON');
 await evaluate('localStorage.removeItem("cafe-photo-qa-SALON")');
 await navigate('SALON');
 for(const color of ['green','orange']){
  await evaluate(`(async()=>{const c=document.createElement('canvas');c.width=80;c.height=40;const ctx=c.getContext('2d');ctx.fillStyle=${JSON.stringify(color)};ctx.fillRect(0,0,80,40);const blob=await new Promise(r=>c.toBlob(r,'image/png'));const files=new DataTransfer();files.items.add(new File([blob],'dummy-logo.png',{type:'image/png'}));const input=document.querySelector('input[aria-label="Upload business logo"]');input.files=files.files;input.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await wait(`window.qa.uploads.length>0 && document.querySelector('img[alt="Business Logo"]')?.src.includes('/__qa/image/')`,'logo upload');
  const logo=await evaluate(`document.querySelector('img[alt="Business Logo"]').src`);
  await evaluate(`[...document.querySelectorAll('button')].find(el=>el.textContent.trim()==='Save Changes').click()`);
  await wait(`window.qa.patches.length>0 && window.qa.branch().metadata.logoUrl===${JSON.stringify(logo)}`,'save logo');
  assert(await evaluate('window.qa.branch().metadata.coverPhotos.length===1'),'business logo upload preserves cover '+color);
  await navigate('SALON');
  await wait(`document.querySelector('img[alt="Business Logo"]')?.src===${JSON.stringify(logo)}`,'reopen logo');
  await wait(`document.querySelector('img[alt="Business Logo"]').naturalWidth===80`,'logo image loads');
  assert(true,'business logo upload/save/reopen '+color);
 }
 await navigate('empty');
 assert(await evaluate(`!document.querySelector('img[alt="Café Photo"]') && document.body.textContent.includes('Upload Café Photo')`),'café without an image keeps placeholder and upload option');
 for(const mode of ['HOTEL','SALON','RESTAURANT']){
  await navigate(mode);
  assert(await evaluate(`!!document.querySelector('input[aria-label="Upload business logo"]') && !document.querySelector('input[aria-label="Upload café photo"]')`),mode+' retains Business Logo');
 }
 assert(errors.length===0,'no browser runtime exceptions');
 await send('Browser.close');
}finally{ws?.close();chrome.kill();await server.close();}
