import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/single-breadcrumb-fixture.jsx','utf8'));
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
 const pages={
 SALON:[['settings/pages/CreateStaffPanelPage.jsx','/settings/staff-panels'],['settings/pages/CustomThemePage.jsx','/settings/custom-theme'],['settings/pages/CustomFontPage.jsx','/settings/custom-font'],['customers/pages/CustomersDirectoryPage.jsx','/customers'],['customers/pages/LoyaltyDirectoryPage.jsx','/salon/loyalty/members'],['marketing/pages/CampaignsPage.jsx','/marketing/campaigns'],['inventory/pages/AddItemPage.jsx','/inventory/items/new'],['inventory/pages/AddCategoryPage.jsx','/inventory/categories']],
 CAFE:[['settings/pages/CreateStaffPanelPage.jsx','/settings/staff-panels'],['restaurant/pages/TablesPage.jsx','/restaurant/tables'],['restaurant/pages/CreateTablePage.jsx','/restaurant/tables'],['restaurant/pages/KitchenTicketsView.jsx','/restaurant/kds'],['pos/pages/ItemBillingPage.jsx','/pos/items'],['pos/pages/TableBillingPage.jsx','/pos/tables'],['pos/pages/PosBillHistoryPage.jsx','/pos/history'],['pos/pages/BillCheckoutPage.jsx','/pos/bill'],['inventory/pages/AddItemPage.jsx','/inventory/items/new'],['inventory/pages/AddCategoryPage.jsx','/inventory/categories'],['customers/pages/CustomersDirectoryPage.jsx','/customers'],['customers/pages/LoyaltyDirectoryPage.jsx','/customers/loyalty'],['marketing/pages/CampaignsPage.jsx','/marketing/campaigns']],
 HOTEL:[['settings/pages/CreateStaffPanelPage.jsx','/settings/staff-panels'],['hotel/pages/HotelInboxPage.jsx','/hotel/inbox'],['hotel/pages/HotelReviewsPage.jsx','/hotel/reviews'],['hotel/pages/KycPoliceRegisterPage.jsx','/hotel/kyc-compliance'],['hotel/pages/DisputesClaimsPage.jsx','/hotel/disputes'],['hotel/pages/ExtraPaxAddonsPage.jsx','/hotel/hourly-stays'],['hotel/pages/PayoutsLedgerPage.jsx','/hotel/payouts'],['hotel/pages/RestrictionsStopSellPage.jsx','/hotel/restrictions'],['hotel/pages/ShiftHandoverPage.jsx','/hotel/operations/shift-handover'],['hotel/pages/StaffRolesAuditPage.jsx','/hotel/staff']]
 };
 const visit=async(view,path)=>{
  await evaluate(`window.selectView(${JSON.stringify(view)},${JSON.stringify(path)})`);
  for(let i=0;i<180;i++){const state=await evaluate(`({ready:!!document.querySelector('[data-qa-view="${view}"]')&&!document.querySelector('[data-qa-loading]'),error:document.querySelector('[data-qa-error]')?.textContent})`);if(state.error)throw Error(view+': '+state.error);if(state.ready){await delay(120);return;}await delay(100);}
  throw Error('Could not render '+view);
 };
 for(const category of ['SALON','CAFE','HOTEL']){
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:`http://127.0.0.1:5183/.local/profile-qa.html?category=${category}`});
  for(let i=0;i<120;i++){if(await evaluate(`typeof window.selectView==='function'`))break;await delay(100);}
  for(const [view,path]of pages[category]){
   await visit(view,path);
   assert(await evaluate(`document.querySelectorAll('[aria-label=Breadcrumb]').length===1 && !document.querySelector('[data-page-breadcrumb]') && !!document.querySelector('[data-qa-view] h1')`),category+' has one trail and keeps page title: '+view);
   if(view.includes('CreateStaffPanel')){
    assert(await evaluate(`!document.body.innerText.includes('5. Staff & Roles Management') && [...document.querySelectorAll('button')].some(el=>el.textContent.toLowerCase().includes('create staff panel'))`),category+' staff-panel duplicate removed and create action retained');
    let shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile(`../tmp/${category.toLowerCase()}-single-breadcrumb-staff.png`,Buffer.from(shot.data,'base64'));
   }
   if(view.includes('CustomersDirectory'))assert(await evaluate(`document.body.innerText.includes('Live data from your business')`),category+' customer live status retained');
   if(view.includes('LoyaltyDirectory'))assert(await evaluate(`document.body.innerText.includes('Point Balances & Wallets')`),category+' loyalty status retained');
  }
  await visit('settings/pages/CreateStaffPanelPage.jsx','/settings/staff-panels');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await delay(100);
  assert(await evaluate(`document.querySelectorAll('[aria-label=Breadcrumb]').length===1 && document.documentElement.scrollWidth<=innerWidth`),category+' mobile has one trail without overflow');
  await evaluate(`window.setNav('side')`);await delay(150);
  assert(await evaluate(`document.querySelectorAll('[aria-label=Breadcrumb]').length===1 && !document.body.innerText.includes('5. Staff & Roles Management')`),category+' sidebar layout has one trail');
 }
 await evaluate(`window.go('/qa-standalone')`);await delay(150);
 assert(await evaluate(`document.querySelectorAll('[aria-label=Breadcrumb]').length===1 && !!document.querySelector('[data-page-breadcrumb]') && document.body.innerText.includes('Standalone page')`),'Standalone page retains its breadcrumb when no owner layout is present');
 assert(errors.length===0,'No browser runtime exceptions');
 await send('Browser.close');
} finally {ws?.close();chrome.kill();await server.close();}
