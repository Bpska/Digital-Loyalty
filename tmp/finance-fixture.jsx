
import React from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,Routes,Route} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import '/src/index.css';
import AppShell from '/src/shared/components/layout/AppShell.jsx';
import SalonDashboard from '/src/modules/salon/pages/SalonDashboardPage.jsx';
import CafeDashboard from '/src/modules/restaurant/pages/RestaurantDashboardPage.jsx';
import HotelDashboard from '/src/modules/hotel/pages/HotelDashboardPage.jsx';
const category='CAFE';
const Dashboard=category==='HOTEL'?HotelDashboard:category==='CAFE'?CafeDashboard:SalonDashboard;
const route='/restaurant/finance/revenue';
import {useAuthStore} from '/src/shared/store/authStore.js';
import {useMockSessionStore} from '/src/shared/store/mockSessionStore.js';
import {httpClient} from '/src/core/api/httpClient.js';
const business={id:'10000000-0000-4000-8000-000000000001',name:'Refresh QA Salon',category};
const user={id:'10000000-0000-4000-8000-000000000002',name:'QA Owner',email:'qa@example.invalid',business,businessId:business.id,businessCategory:category,membershipRole:'OWNER',memberships:[{business,role:'OWNER',businessId:business.id}]};
const branch={id:'10000000-0000-4000-8000-000000000003',businessId:business.id,business,name:business.name,isPrimary:true,city:'Test City'};
window.calls={};window.authStore=useAuthStore;
httpClient.defaults.adapter=async config=>{
 const url=config.url.split('?')[0];
 if(url==='/business/restaurant/finance'){window.financeRequests=(window.financeRequests||[]).concat(config.params);const response=await fetch('http://127.0.0.1:5199/finance?'+new URLSearchParams(config.params));return {data:await response.json(),status:200,statusText:'OK',headers:{},config};}window.calls[url]=(window.calls[url]||0)+1;
 return {data:url==='/auth/me'?user:url==='/branches'?[branch]:url==='/business/hotel/properties'?[{id:business.id,name:business.name,rooms:[],roomTypes:[]}]:url==='/tenancy/current'?business:[],status:200,statusText:'OK',headers:{},config};
};
localStorage.clear();useAuthStore.getState().setAuth(user,'qa-only',null);useMockSessionStore.getState().setBusinessCategory(category);
import FinancePage from '/src/modules/restaurant/pages/CafeFinancePage.jsx';
const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
createRoot(document.getElementById('root')).render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[route]}><Routes><Route element={<AppShell/>}><Route path='/restaurant/finance/revenue' element={<FinancePage/>}/><Route path='/restaurant/finance/average-order-value' element={<FinancePage metric='averageOrderValue'/>}/></Route></Routes></MemoryRouter></QueryClientProvider>);
