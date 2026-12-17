import { createServer } from '../../node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { X509Certificate, createHash } from 'node:crypto';
const expectCrash = process.argv.includes('--expect-crash');
const secure = process.argv.includes('--https');
const workspace = process.cwd();
const key = secure ? await readFile('tmp/qa01-nginx-test/key.pem') : undefined;
const cert = secure ? await readFile('tmp/qa01-nginx-test/cert.pem') : undefined;
const spki = cert ? createHash('sha256').update(new X509Certificate(cert).publicKey.export({type:'spki',format:'der'})).digest('base64') : null;
const root = path.resolve('frontend'); process.chdir(root);
await mkdir('.local', {recursive:true});
await writeFile('.local/qa02-profile.html','<html><body><div id="root"></div><script type="module" src="/.local/qa02-profile.jsx"></script></body></html>');
await writeFile('.local/qa02-profile.jsx', await readFile('scripts/qa/qa02-business-profile-fixture.jsx','utf8'));
const frameHtml = `<html><body><p id="preview-name"></p><script>
window.drafts=[];
addEventListener('message', event => {let data;try{data=JSON.parse(event.data)}catch{return}
if(data.type==='draft'){window.drafts.push(data);document.querySelector('#preview-name').textContent=data.payload.name;
parent.postMessage(JSON.stringify({channel:data.channel,instance:data.instance,type:'rendered'}),location.origin);}});
parent.postMessage(JSON.stringify({channel:'heylane.owner-preview',type:'ready'}),location.origin);
</script></body></html>`;
const server = await createServer({root,logLevel:'error',plugins:[{name:'qa02-frame-fixture',enforce:'pre',configureServer(server){server.middlewares.use((req,res,next)=>{
if(req.url?.startsWith('/mobile-preview/index.html')){res.setHeader('Content-Type','text/html');res.end(frameHtml);return;}next();});}}],server:{host:'127.0.0.1',port:5192,strictPort:true,...(secure?{https:{key,cert}}:{})}});
await server.listen();
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', ...(spki ? ['--ignore-certificate-errors-spki-list='+spki] : []), '--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows', '--no-first-run', '--remote-debugging-port=9242', `--user-data-dir=${path.resolve('../tmp/qa02-profile-chrome-qa')}`, 'about:blank'], {windowsHide:true,stdio:'ignore'});
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));
let ws;
try {
 let tabs;
 for(let i=0;i<40;i++){try{tabs=await (await fetch('http://127.0.0.1:9242/json')).json();break;}catch{await delay(250);}}
 if(!tabs) throw Error('Browser did not start');
 ws = new WebSocket(tabs.find(tab=>tab.type==='page').webSocketDebuggerUrl);
 await new Promise(resolve=>ws.addEventListener('open',resolve,{once:true}));
 let seq=0; const pending=new Map();const errors=[];
 ws.addEventListener('message',event=>{const msg=JSON.parse(event.data); if(msg.id){const item=pending.get(msg.id);pending.delete(msg.id);msg.error?item.reject(Error(JSON.stringify(msg.error))):item.resolve(msg.result);}if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 const evaluate=async(expression)=>{const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result.value;};
 const assert=(ok,label)=>{if(!ok)throw Error(label);console.log('PASS '+label);};
 const wait=async(expr,label)=>{for(let i=0;i<150;i++){if(await evaluate(expr))return;await delay(100);}throw Error('Timed out '+label);};
 const click=async label=>evaluate(`Array.from(document.querySelectorAll('button')).find(el=>el.textContent.trim()===${JSON.stringify(label)})?.click()`);
 const fill=async value=>evaluate(`(()=>{const input=document.querySelector('input[placeholder="Enter a short tagline for your business"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,${JSON.stringify(value)});input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 const origin=(secure?'https':'http')+'://127.0.0.1:5192';
 const navigate=async(mode,extra='')=>{const result=await send('Page.navigate',{url:origin+'/.local/qa02-profile.html?mode='+mode+extra});if(result.errorText)throw Error(result.errorText);};
 await send('Runtime.enable'); await send('Page.enable');
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`Object.defineProperty(globalThis.crypto,'randomUUID',{value:undefined,configurable:true});if(new URLSearchParams(location.search).has('noCrypto'))Object.defineProperty(window,'crypto',{value:undefined,configurable:true});`});
 for(const mode of ['CAFE','HOTEL']){
  const previousErrors=errors.length;
  await navigate(mode);
  if(expectCrash){
   await wait('!!window.qa','fixture loaded');await delay(700);
   assert(errors.slice(previousErrors).some(error=>error.includes('randomUUID is not a function') && error.includes('MobileBusinessAppPreview')), mode+' reproduces shared preview crash');
   console.log(errors.slice(previousErrors).find(error=>error.includes('randomUUID is not a function'))?.split('\n').slice(0,5).join('\n'));
   continue;
  }
  await wait(`!!document.querySelector('input[placeholder="Enter a short tagline for your business"]') && !!document.querySelector('[data-mobile-preview-ready="true"]')`,mode+' editor ready');
  assert(await evaluate(`typeof crypto.randomUUID==='undefined' && !!document.querySelector('h1')?.textContent.includes('My Business Profile')`),mode+' profile heading renders without randomUUID');
  assert(await evaluate(`document.body.textContent.includes(${JSON.stringify(mode==='HOTEL'?'Dummy Stays QA02':'Dummy Cafe QA02')}) && document.querySelector('textarea').value==='Saved dummy profile details'`),mode+' saved name and description render');
  const instance=await evaluate(`document.querySelector('iframe').contentWindow.drafts.at(-1).instance`);
  assert(typeof instance==='string' && instance.length>0,mode+' preview handshake uses a string instance');
  const updated='QA02 '+mode+' saved edit';
  await fill(updated);
  await wait(`document.querySelector('iframe').contentWindow.drafts.at(-1).payload.profile.tagline===${JSON.stringify(updated)}`,'preview draft updated');
  assert(await evaluate(`document.querySelector('iframe').contentWindow.drafts.every(d=>d.instance===${JSON.stringify(instance)})`),mode+' preview instance stays stable across edits/re-renders');
  await click('Save Changes');
  await wait(`window.qa.patches.length>0 && window.qa.branch().metadata.tagline===${JSON.stringify(updated)}`,'profile saved');
  assert(await evaluate(`!JSON.stringify(window.qa.patches).includes(${JSON.stringify(instance)})`),mode+' UI instance never sent in saved API data');
  await navigate(mode);
  await wait(`document.querySelector('input[placeholder="Enter a short tagline for your business"]')?.value===${JSON.stringify(updated)}`,'saved edit reloaded');
  assert(true,mode+' save and reload preserve edited tagline');
  assert(errors.length===previousErrors,mode+' no browser runtime exceptions');
 }
 if(!expectCrash){
  await navigate('CAFE','&noCrypto=1');
  await wait(`!!document.querySelector('[data-mobile-preview-ready="true"]')`,'no Crypto API preview');
  assert(await evaluate(`typeof window.crypto==='undefined' && !!document.querySelector('h1')?.textContent.includes('My Business Profile')`),'Profile works even without the entire Crypto API');
  if(secure)assert(await evaluate(`location.protocol==='https:' && window.isSecureContext`),'Local HTTPS fixture is a secure context (test certificate pinned only)');
 }
 await send('Browser.close');
} finally { ws?.close(); chrome.kill(); await server.close(); }
