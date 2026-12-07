import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/command-theme-fixture.jsx','utf8'));
const server = await createServer({ root, server: { port: 5183, host: '127.0.0.1', strictPort: true }, logLevel: 'error' });
await server.listen();
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=9227', `--user-data-dir=${path.resolve('../tmp/profile-chrome-qa')}`, 'about:blank'], {windowsHide:true,stdio:'ignore'});
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));
let ws;
try {
 let tabs;
 for(let i=0;i<40;i++){try{tabs=await (await fetch('http://127.0.0.1:9227/json')).json();break;}catch{await delay(250);}}
 if(!tabs) throw Error('Browser did not start');
 ws = new WebSocket(tabs.find(tab=>tab.type==='page').webSocketDebuggerUrl);
 await new Promise(resolve=>ws.addEventListener('open',resolve,{once:true}));
 let seq=0; const pending=new Map();const errors=[];
 ws.addEventListener('message',event=>{const msg=JSON.parse(event.data); if(msg.id){const item=pending.get(msg.id);pending.delete(msg.id);msg.error?item.reject(Error(JSON.stringify(msg.error))):item.resolve(msg.result);}if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.text);});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 const evaluate=async(expression)=>{const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result.value;};
 const assert=(condition,message)=>{if(!condition)throw Error(message);console.log('PASS '+message);};
 const click=async(text)=>evaluate(`(()=>{const button=[...document.querySelectorAll('button')].find(el=>el.textContent.trim()===${JSON.stringify(text)});if(!button)throw Error('Missing button: '+${JSON.stringify(text)});button.click();})()`);
 await send('Runtime.enable');await send('Page.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1100,deviceScaleFactor:1,mobile:false});
 const waitFor=async(expression,label)=>{for(let i=0;i<160;i++){if(await evaluate(expression))return;await delay(300);}throw Error('Timed out: '+label);};
 const fill=async(selector,valueExpression)=>evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing field');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,${valueExpression});el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 const fillLabel=async(label,valueExpression)=>evaluate(`(()=>{const el=[...document.querySelectorAll('dialog label')].find(el=>el.textContent.startsWith(${JSON.stringify(label)}))?.querySelector('input');if(!el)throw Error('Missing label');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,${valueExpression});el.dispatchEvent(new Event('input',{bubbles:true}));})()`);


 for(const category of ['SALON','CAFE','HOTEL']){
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1050,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'http://127.0.0.1:5183/.local/profile-qa.html?intro=none&category='+category});
  await waitFor(`!!window.themeStore && !!document.querySelector('header')`,'owner panel '+category);
  await evaluate(`window.themeStore.getState().resetTheme();window.dispatchEvent(new CustomEvent('heylane_open_command_palette'))`);
  await waitFor(`!!document.querySelector('[role="dialog"] .command-result')`,'search results');
  assert(await evaluate(`getComputedStyle(document.querySelector('.command-panel')).backgroundColor==='rgb(255, 255, 255)' && getComputedStyle(document.querySelector('.command-tab[aria-pressed="true"]')).backgroundColor==='rgb(17, 17, 17)'`),category+' search defaults match dashboard white surfaces and black accents');
  assert(await evaluate(`document.querySelector('.command-footer').innerText.includes(String.fromCharCode(8593)) && document.querySelector('.command-close').innerText.toUpperCase().includes('ESC') && !document.querySelector('.command-result-subtitle').textContent.includes(' ? ')`),category+' shortcut hints and descriptions are correctly displayed');
  await evaluate(`window.themeStore.getState().saveTheme(window.themePresets.find(theme=>theme.id==='royal-indigo'))`);await delay(300);
  assert(await evaluate(`getComputedStyle(document.querySelector('.command-tab[aria-pressed="true"]')).backgroundColor==='rgb(79, 70, 229)' && getComputedStyle(document.querySelector('.command-result-title')).color==='rgb(30, 27, 75)'`),category+' selected theme changes the open search panel dynamically');
  await evaluate(`window.themeStore.getState().saveTheme({...window.themePresets[0],id:'qa-custom',sectionBg:'#18212F',pageBg:'#0F172A',textColor:'#F5FAFF',mutedTextColor:'#C4CDD9',accentColor:'#38BDF8',accentTextColor:'#001523',borderColor:'#334155'})`);await delay(300);
  assert(await evaluate(`getComputedStyle(document.querySelector('.command-panel')).backgroundColor==='rgb(24, 33, 47)' && getComputedStyle(document.querySelector('.command-tab[aria-pressed="true"]')).color==='rgb(0, 21, 35)'`),category+' custom surface, text and accent colors are respected');
  await evaluate(`(()=>{const input=document.querySelector('[role="combobox"]');input.focus();for(let i=0;i<12;i++)input.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));})()`);await delay(80);
  assert(await evaluate(`document.querySelector('[role="option"][aria-selected="true"]').dataset.resultIndex==='12' && document.querySelector('.command-results').scrollTop>0`),category+' keyboard selection scrolls only the result list');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await delay(300);
  assert(await evaluate(`(()=>{const panel=document.querySelector('.command-panel').getBoundingClientRect();return panel.left>=0&&panel.right<=innerWidth&&panel.bottom<=innerHeight&&document.querySelector('.command-filters').scrollWidth<=document.querySelector('.command-filters').clientWidth&&document.querySelector('.command-shortcuts').scrollWidth<=document.querySelector('.command-shortcuts').clientWidth;})()`),category+' mobile panel, filters and shortcuts fit without horizontal scrolling');
  await evaluate(`document.querySelector('[role="combobox"]').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);await delay(50);
  assert(await evaluate(`!document.querySelector('[role="dialog"]')`),category+' Escape closes search');
  await evaluate(`window.dispatchEvent(new CustomEvent('heylane_open_command_palette'))`);await waitFor(`!!document.querySelector('.command-shortcut')`,'quick action');
  await evaluate(`document.querySelector('.command-shortcut').click()`);await delay(300);
  const expected=category==='SALON'?'/salon/book':category==='HOTEL'?'/hotel/front-desk/dashboard':'/pos/items';
  assert(await evaluate(`window.testPath===${JSON.stringify(expected)} && !document.querySelector('[role="dialog"]')`),category+' quick action opens the correct screen');
 }
 assert(errors.length===0,'No search panel runtime exceptions');
 await send('Browser.close');
} finally {ws?.close();chrome.kill();await server.close();}
