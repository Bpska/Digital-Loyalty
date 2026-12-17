import { spawn } from 'node:child_process';
import path from 'node:path';
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows', '--no-first-run', '--remote-debugging-port=9241', `--user-data-dir=${path.resolve('tmp/qa01-beta-chrome-probe')}`, 'about:blank'], {windowsHide:true,stdio:'ignore'});
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));
let ws;
try {
 let tabs;
 for(let i=0;i<40;i++){try{tabs=await (await fetch('http://127.0.0.1:9241/json')).json();break;}catch{await delay(250);}}
 if(!tabs) throw Error('Browser did not start');
 ws = new WebSocket(tabs.find(tab=>tab.type==='page').webSocketDebuggerUrl);
 await new Promise(resolve=>ws.addEventListener('open',resolve,{once:true}));
 let seq=0; const pending=new Map();const errors=[];
 ws.addEventListener('message',event=>{const msg=JSON.parse(event.data); if(msg.id){const item=pending.get(msg.id);pending.delete(msg.id);msg.error?item.reject(Error(JSON.stringify(msg.error))):item.resolve(msg.result);}if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.text);});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 const evaluate=async(expression)=>{const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result.value;};
 await send('Runtime.enable'); await send('Page.enable');
 const result = await send('Page.navigate',{url:process.argv[2] || 'http://16.179.61.140/login?qa=QA-01'});
 if (result.errorText) throw Error(`Chrome could not load the beta page: ${result.errorText}`);
 await delay(2500);
 const context = await evaluate(`({ origin: location.origin, protocol: location.protocol, secureContext: window.isSecureContext, randomUUID: typeof crypto.randomUUID, title: document.title })`);
 console.log(JSON.stringify({navigationError:result.errorText || null, ...context}));
 await send('Browser.close');
} finally { ws?.close(); chrome.kill(); }
