import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/page-width-fixture.jsx','utf8'));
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
 SALON:[['salon/pages/SalonAllServicesPage.jsx','/salon/services'],['salon/pages/SalonAddServicePage.jsx','/salon/services/new'],['salon/pages/SalonAddStaffPage.jsx','/salon/staff/new'],['salon/pages/SalonAllBookingsPage.jsx','/salon/bookings'],['salon/pages/SalonDashboardPage.jsx','/salon/dashboard'],['settings/pages/AccountProfilePage.jsx','/account/profile'],['settings/pages/HeyLanePageEditor.jsx','/settings/business'],['settings/pages/PrintersTerminalsPage.jsx','/settings/printers'],['settings/pages/AuditLogPage.jsx','/settings/audit']],
 CAFE:[['restaurant/pages/RestaurantDashboardPage.jsx','/restaurant/dashboard'],['inventory/pages/AddItemPage.jsx','/inventory/items/new'],['inventory/pages/AddCategoryPage.jsx','/inventory/categories'],['restaurant/pages/TablesPage.jsx','/restaurant/tables'],['restaurant/pages/KitchenTicketsView.jsx','/restaurant/kds'],['settings/pages/StaffRolesPage.jsx','/settings/staff'],['settings/pages/CustomThemePage.jsx','/settings/custom-theme'],['settings/pages/NotificationsPanelPage.jsx','/account/notifications'],['pos/pages/ItemBillingPage.jsx','/pos/items'],['pos/pages/TableBillingPage.jsx','/pos/tables'],['pos/pages/PosBillHistoryPage.jsx','/pos/history']],
 HOTEL:[['hotel/pages/HotelDashboardPage.jsx','/hotel/dashboard'],['hotel/pages/FrontDeskSuitePage.jsx','/hotel/front-desk/dashboard'],['hotel/pages/RoomManagementPage.jsx','/hotel/rooms'],['hotel/pages/HotelExpensesPage.jsx','/hotel/operations/expenses'],['hotel/pages/HotelMaintenancePage.jsx','/hotel/operations/maintenance'],['hotel/pages/ShiftHandoverPage.jsx','/hotel/operations/shift-handover'],['hotel/pages/HotelInboxPage.jsx','/hotel/inbox'],['hotel/pages/HotelReviewsPage.jsx','/hotel/reviews'],['hotel/pages/KycPoliceRegisterPage.jsx','/hotel/kyc-compliance'],['hotel/pages/DisputesClaimsPage.jsx','/hotel/disputes'],['hotel/pages/ExtraPaxAddonsPage.jsx','/hotel/hourly-stays'],['hotel/pages/PayoutsLedgerPage.jsx','/hotel/payouts'],['hotel/pages/RestrictionsStopSellPage.jsx','/hotel/restrictions']]
 };
 const visit=async(view,path)=>{
  await evaluate(`window.selectView(${JSON.stringify(view)},${JSON.stringify(path)})`);
  for(let i=0;i<180;i++){const state=await evaluate(`({ready:!!document.querySelector('[data-qa-view="${view}"]')&&!document.querySelector('[data-qa-loading]'),error:document.querySelector('[data-qa-error]')?.textContent})`);if(state.error)throw Error(view+': '+state.error);if(state.ready){await delay(150);return;}await delay(100);}
  throw Error('Could not render '+view);
 };
 for(const category of ['SALON','CAFE','HOTEL']){
  await send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:`http://127.0.0.1:5183/.local/profile-qa.html?category=${category}`});
  for(let i=0;i<120;i++){if(await evaluate(`typeof window.selectView==='function'`))break;await delay(100);}
  for(const [view,path]of pages[category]){
   await visit(view,path);
   const result=await evaluate(`(()=>{const nav=document.querySelector('nav[aria-label=Breadcrumb]');const n=nav.getBoundingClientRect();const page=document.querySelector('[data-qa-view="${view}"]');const root=page.firstElementChild;const marked=[...page.querySelectorAll('.owner-page-container')].filter(el=>!el.closest('[role=dialog],dialog'));return {pageGutters:!!document.querySelector('[data-owner-content-gutters=page]'),root:root.getBoundingClientRect().width,nav:n.width,marked:marked.map(el=>({width:el.getBoundingClientRect().width,left:el.getBoundingClientRect().left,padding:parseFloat(getComputedStyle(el).paddingLeft)+parseFloat(getComputedStyle(el).paddingRight)})),overflow:document.documentElement.scrollWidth>innerWidth};})()`);
   assert(result.root>=result.nav-2 && !result.overflow,category+' full-width root '+view);
   for(const box of result.marked)assert(Math.abs(box.width-(result.pageGutters?box.padding:0)-result.nav)<=2,category+' page container fills available width '+view);
   if(view.includes('SalonAllServices')){
    assert(await evaluate(`parseFloat(getComputedStyle(document.querySelector('article')).paddingLeft)>0`),'Service card padding preserved');
    await evaluate(`document.querySelector('[aria-haspopup=menu]').click()`);await delay(80);await evaluate(`document.querySelector('[role=menuitem]').click()`);await delay(100);
    assert(await evaluate(`document.querySelector('dialog').getBoundingClientRect().width<=650 && parseFloat(getComputedStyle(document.querySelector('dialog form')).paddingLeft)>0`),'Edit dialog remains compact with internal padding');
    await evaluate(`document.querySelector('dialog button[aria-label="Close edit service"]').click()`);await delay(80);
    let shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile('../tmp/salon-services-full-width.png',Buffer.from(shot.data,'base64'));
   }
   if(view.includes('SalonAddService')){
    assert(await evaluate(`parseFloat(getComputedStyle(document.querySelector('form')).paddingLeft)>0`),'Service form padding preserved');
    let shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile('../tmp/salon-add-service-full-width.png',Buffer.from(shot.data,'base64'));
   }
  }
  const [view,path]=pages[category].find(([view])=>view.includes('AddService')||view.includes('AddItem')||view.includes('HotelExpenses'));
  await visit(view,path);
  for(const width of [1024,390]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width===390});await delay(100);
   assert(await evaluate(`document.documentElement.scrollWidth<=innerWidth && document.querySelector('[data-qa-view]').getBoundingClientRect().width>=document.querySelector('nav[aria-label=Breadcrumb]').getBoundingClientRect().width-2`),category+' responsive width '+width);
  }
  await evaluate(`window.setNav('side')`);await delay(150);
  assert(await evaluate(`document.documentElement.scrollWidth<=innerWidth`),category+' sidebar layout has no overflow');
 }
 assert(errors.length===0,'No browser runtime exceptions');
 await send('Browser.close');
} finally {ws?.close();chrome.kill();await server.close();}
