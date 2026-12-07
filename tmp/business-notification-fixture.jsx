
import React from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,Routes,Route} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import '/src/index.css';
import AppShell from '/src/shared/components/layout/AppShell.jsx';
const category=new URLSearchParams(window.location.search).get('category') || 'HOTEL';
const route=category==='HOTEL'?'/hotel/dashboard':category==='CAFE'?'/restaurant/dashboard':'/salon/dashboard';
const Dashboard=()=> <div><h1>Notification browser QA</h1><button type="button" onClick={()=>document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))}>Enable page sound</button></div>;
import {useAuthStore} from '/src/shared/store/authStore.js';
import {useMockSessionStore} from '/src/shared/store/mockSessionStore.js';
import {useBusinessNotificationStore} from '/src/shared/notifications/businessNotificationStore.js';
import {httpClient} from '/src/core/api/httpClient.js';
const business={id:category==='HOTEL'?'10000000-0000-4000-8000-000000000001':category==='CAFE'?'10000000-0000-4000-8000-000000000101':'10000000-0000-4000-8000-000000000201',name:'Notification QA Business',category};
const user={id:'10000000-0000-4000-8000-000000000002',name:'QA Owner',email:'qa@example.invalid',business,businessId:business.id,businessCategory:category,membershipRole:'OWNER',memberships:[{business,role:'OWNER',businessId:business.id}]};
const branch={id:'10000000-0000-4000-8000-000000000003',businessId:business.id,business,name:business.name,isPrimary:true,city:'Test City'};
window.calls={};window.authStore=useAuthStore;
window.soundNotes=0;
window.AudioContext=class {
 state='suspended';currentTime=0;destination={};
 resume=async()=>{this.state='running';};close=async()=>{this.state='closed';};
 createOscillator=()=>({frequency:{value:0},connect(){},disconnect(){},start(){window.soundNotes++;},stop(){}});
 createGain=()=>({gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}});
};
window.originalUser=user;window.notificationStore=useBusinessNotificationStore;
const feedKey='qa-notification-feed:'+category;
let feed=JSON.parse(sessionStorage.getItem(feedKey)||'[]');
const save=()=>sessionStorage.setItem(feedKey,JSON.stringify(feed));
window.addAlert=(id)=>{const kind=category;feed.unshift({id,kind,title:kind==='HOTEL'?'New app room booking':kind==='CAFE'?'New app order':'New app salon booking',message:'QA Customer: a new mobile booking or order has been received.',link:route,createdAt:new Date().toISOString(),unread:true,dismissed:false});save();};
httpClient.defaults.adapter=async config=>{
 const url=config.url.split('?')[0];window.calls[url]=(window.calls[url]||0)+1;
 let data=[];
 if(url==='/auth/me')data=useAuthStore.getState().user||user;
 else if(url==='/branches')data=[branch];
 else if(url==='/tenancy/current')data=business;
 else if(url==='/business/notifications')data={notifications:useAuthStore.getState().user.businessId===business.id?feed.map(item=>({...item})):[],unreadCount:useAuthStore.getState().user.businessId===business.id?feed.filter(item=>item.unread).length:0};
 else if(url==='/business/notifications/read'){const ids=JSON.parse(config.data).ids;feed=feed.map(item=>ids.includes(item.id)?{...item,unread:false}:item);save();data={updated:ids.length};}
 else if(url.endsWith('/dismiss')){const id=url.split('/').at(-2);feed=feed.map(item=>item.id===id?{...item,dismissed:true}:item);save();data={updated:1};}
 return {data,status:200,statusText:'OK',headers:{},config};
};
useAuthStore.getState().setAuth(user,'qa-only',null);useMockSessionStore.getState().setBusinessCategory(category);
const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
createRoot(document.getElementById('root')).render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[route]}><Routes><Route element={<AppShell/>}><Route path={route} element={<Dashboard/>}/></Route></Routes></MemoryRouter></QueryClientProvider>);
