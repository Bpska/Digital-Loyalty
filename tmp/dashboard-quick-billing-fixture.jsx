
import React from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,Routes,Route,useNavigate,useLocation} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import '/src/index.css';
import AppShell from '/src/shared/components/layout/AppShell.jsx';
import SalonDashboard from '/src/modules/salon/pages/SalonDashboardPage.jsx';
import CafeDashboard from '/src/modules/restaurant/pages/RestaurantDashboardPage.jsx';
import HotelDashboard from '/src/modules/hotel/pages/HotelDashboardPage.jsx';
import {useAuthStore} from '/src/shared/store/authStore.js';
import {useMockSessionStore} from '/src/shared/store/mockSessionStore.js';
import {httpClient} from '/src/core/api/httpClient.js';
const category='CAFE';
const business={id:'10000000-0000-4000-8000-000000000001',name:'Refresh QA Salon',category};
const user={id:'10000000-0000-4000-8000-000000000002',name:'QA Owner',email:'qa@example.invalid',business,businessId:business.id,businessCategory:category,membershipRole:'OWNER',memberships:[{business,role:'OWNER',businessId:business.id}]};
const branch={id:'10000000-0000-4000-8000-000000000003',businessId:business.id,business,name:business.name,isPrimary:true,city:'Test City'};
window.calls={};window.authStore=useAuthStore;
const table={id:'table-qa',name:'Table 7',capacity:4,status:'OCCUPIED',activeOrder:{items:[{id:'coffee',name:'Table Coffee',qty:3,price:80}],subtotal:240,total:252,customerName:'QA Guest',customerPhone:'9000000000'}};
window.table=table;window.requests=[];
httpClient.defaults.adapter=async config=>{
 const url=config.url.split('?')[0];window.requests.push({url,method:config.method,data:config.data});
 if(url.endsWith('/bills/settle')&&window.failPayment)throw {response:{data:{message:'QA payment unavailable'}}};
 const data=url==='/auth/me'?user:url==='/branches'?[branch]:url==='/business/restaurant/tables'?[table]:url==='/business/catalogue/items'?[{id:'coffee',name:'QA Coffee',price:80}]:url==='/tenancy/current'?business:[];
 return {data,status:200,statusText:'OK',headers:{},config};
};
localStorage.clear();useAuthStore.getState().setAuth(user,'qa-only',null);useMockSessionStore.getState().setBusinessCategory(category);
import Dashboard from '/src/modules/restaurant/pages/RestaurantDashboardPage.jsx';
import ItemBilling from '/src/modules/pos/pages/ItemBillingPage.jsx';
import TableBilling from '/src/modules/pos/pages/TableBillingPage.jsx';
import Checkout from '/src/modules/pos/pages/BillCheckoutPage.jsx';
import {tenantStorageKey} from '/src/shared/api/tenantStorage.js';
window.draftKey=()=>tenantStorageKey('heylane_pending_bill');
function Observer(){window.navigateTest=useNavigate();window.path=useLocation().pathname;return null;}
const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
createRoot(document.getElementById('root')).render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/restaurant/dashboard']}><Observer/><Routes><Route element={<AppShell/>}><Route path='/restaurant/dashboard' element={<Dashboard/>}/><Route path='/pos/items' element={<ItemBilling/>}/><Route path='/pos/tables' element={<TableBilling/>}/><Route path='/pos/bill' element={<Checkout/>}/></Route></Routes></MemoryRouter></QueryClientProvider>);
