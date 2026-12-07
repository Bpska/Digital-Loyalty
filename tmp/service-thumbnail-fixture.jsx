
import React from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,Routes,Route} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import '/src/index.css';
import AppShell from '/src/shared/components/layout/AppShell.jsx';
import Dashboard from '/src/modules/salon/pages/SalonDashboardPage.jsx';
import {useAuthStore} from '/src/shared/store/authStore.js';
import {useMockSessionStore} from '/src/shared/store/mockSessionStore.js';
import {httpClient} from '/src/core/api/httpClient.js';
const business={id:'10000000-0000-4000-8000-000000000001',name:'Refresh QA Salon',category:'SALON'};
const user={id:'10000000-0000-4000-8000-000000000002',name:'QA Owner',email:'qa@example.invalid',business,businessId:business.id,businessCategory:'SALON',membershipRole:'OWNER',memberships:[{business,role:'OWNER',businessId:business.id}]};
const branch={id:'10000000-0000-4000-8000-000000000003',businessId:business.id,business,name:business.name,isPrimary:true,city:'Test City'};
const services=[{id:'service-photo',name:'QA Haircut',category:'Hair',price:120,status:'AVAILABLE',media:[{kind:'VIDEO',url:'/video.mp4'},{kind:'IMAGE',url:'http://127.0.0.1:5183/salon_interior_illustration.png'}]},{id:'service-no-photo',name:'QA Haircut',category:'Hair',price:100,status:'AVAILABLE',media:[]}];
const bookings=new URLSearchParams(location.search).get('mode')==='catalog'?[]:services.map((service,index)=>({id:'booking-'+index,serviceId:service.id,serviceName:service.name,serviceCategory:'Hair',amount:service.price,status:'COMPLETED',paymentStatus:'PAID',bookingDate:'2026-12-04',bookingTime:'11:00 AM'}));
window.calls={};window.authStore=useAuthStore;
httpClient.defaults.adapter=async config=>{
 const url=config.url.split('?')[0];window.calls[url]=(window.calls[url]||0)+1;
 return {data:url==='/auth/me'?user:url==='/branches'?[branch]:url==='/business/salon/services'?services:url==='/business/salon/bookings'?bookings:url==='/tenancy/current'?business:[],status:200,statusText:'OK',headers:{},config};
};
localStorage.clear();useAuthStore.getState().setAuth(user,'qa-only',null);useMockSessionStore.getState().setBusinessCategory('SALON');
const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
createRoot(document.getElementById('root')).render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/salon/dashboard']}><Routes><Route element={<AppShell/>}><Route path='/salon/dashboard' element={<Dashboard/>}/></Route></Routes></MemoryRouter></QueryClientProvider>);
