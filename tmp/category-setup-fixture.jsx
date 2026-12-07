import RoomManagement from '/src/modules/hotel/pages/RoomManagementPage.jsx';
import PricingRevenue from '/src/modules/hotel/pages/PricingRevenueSuitePage.jsx';
import FinanceAccounts from '/src/modules/hotel/pages/FinanceAccountsSuitePage.jsx';

import React from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,Routes,Route} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import '/src/index.css';
import AppShell from '/src/shared/components/layout/AppShell.jsx';
import SalonDashboard from '/src/modules/salon/pages/SalonDashboardPage.jsx';
import CafeDashboard from '/src/modules/restaurant/pages/RestaurantDashboardPage.jsx';
import HotelDashboard from '/src/modules/hotel/pages/FrontDeskSuitePage.jsx';
const category='HOTEL';
const page=new URLSearchParams(window.location.search).get('page')||'rooms';
const Dashboard=page==='rooms'?RoomManagement:page==='pricing'?PricingRevenue:page==='finance'?FinanceAccounts:HotelDashboard;
const defaultTab=new URLSearchParams(window.location.search).has('manage')?'manage-rooms':'room-types';
const route=category==='HOTEL'?'/hotel/front-desk/bookings':category==='CAFE'?'/restaurant/dashboard':'/salon/dashboard';
import {useAuthStore} from '/src/shared/store/authStore.js';
import {useMockSessionStore} from '/src/shared/store/mockSessionStore.js';
import {httpClient} from '/src/core/api/httpClient.js';
const business={id:'10000000-0000-4000-8000-000000000001',name:'Refresh QA Salon',category};
const user={id:'10000000-0000-4000-8000-000000000002',name:'QA Owner',email:'qa@example.invalid',business,businessId:business.id,businessCategory:category,membershipRole:'OWNER',memberships:[{business,role:'OWNER',businessId:business.id}]};
const branch={id:'10000000-0000-4000-8000-000000000003',businessId:business.id,business,name:business.name,isPrimary:true,city:'Test City'};
window.calls={};window.authStore=useAuthStore;
const property={id:business.id,name:'QA Hotel',rooms:[],roomTypes:[{id:'10000000-0000-4000-8000-000000000009',name:'Deluxe',bedType:'Double',maxAdults:2,maxChildren:0,maxOccupancy:2,baseOccupancy:2,amenities:[],mediaAssets:[],rooms:[]}]};
const sourceRoom={id:'10000000-0000-4000-8000-000000000010',propertyId:property.id,roomTypeId:property.roomTypes[0].id,number:'101',floor:'2',status:'ACTIVE',housekeepingStatus:'CLEAN',usesOwnMedia:false,mediaAssets:[]};
property.roomTypes[0].rooms=[sourceRoom];property.roomTypes[0].totalRooms=1;
property.roomTypes[0].amenities=[{amenity:{code:'WIFI',name:'Free Wi-Fi'}}];
property.roomTypes[0].mediaAssets=[{id:'source-bed',url:'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=300',tag:'Bed',isCover:true}];
sourceRoom.usesOwnMedia=true;sourceRoom.amenityCodes=['BALCONY'];sourceRoom.mediaAssets=[{id:'room-photo',roomId:sourceRoom.id,url:'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=500',tag:'Bathroom',caption:'Room 101 bathroom',isCover:true},{id:'room-video',roomId:sourceRoom.id,url:'/uploads/hotel/room101.mp4',tag:'VIDEO'}];
window.categoryCalls=[];window.copyCalls=[];window.roomMediaCalls=[];window.property=property;
let booking={id:'10000000-0000-4000-8000-000000000004',bookingNumber:'HTL-QA-001',propertyId:property.id,guestName:'QA Guest',guestPhone:'9876543210',checkIn:'2027-01-01',checkOut:'2027-01-03',nightsCount:2,status:'CONFIRMED',channel:'APP',grandTotal:2000,paidAmount:500,balanceAmount:1500,createdAt:'2026-12-04',rooms:[{adults:2,assignment:{room:{number:'101',roomType:{name:'Deluxe Double'}}}}]};
window.bookingsCalls=[];
httpClient.defaults.adapter=async config=>{
 const url=config.url.split('?')[0];window.calls[url]=(window.calls[url]||0)+1;
 window.bookingsCalls.push({url,method:config.method,data:config.data});
 let data=[];
 if(url.endsWith('/category-setup')){const payload=JSON.parse(config.data);window.categoryCalls.push(payload);let category=property.roomTypes.find(t=>t.id===payload.roomTypeId);if(!category){category={id:'new-category-'+window.categoryCalls.length,propertyId:property.id,totalRooms:0,rooms:[]};property.roomTypes.push(category);}Object.assign(category,payload.details,{amenities:payload.amenityCodes.map(code=>({amenity:{code,name:code==='WIFI'?'Free Wi-Fi':'Private balcony'}})),mediaAssets:payload.media.map((m,i)=>({...m,id:m.id||category.id+'-media-'+i,roomId:null}))});data={id:category.id,category};}
 else if(url.endsWith('/copy-room')){const payload=JSON.parse(config.data);window.copyCalls.push(payload);const source=property.roomTypes[0].rooms.find(r=>r.id===payload.sourceRoomId);const rooms=payload.numbers.map((number,i)=>({...source,id:'copy-'+number,number,usesOwnMedia:true,mediaAssets:[]}));property.roomTypes[0].rooms.push(...rooms);property.roomTypes[0].totalRooms+=rooms.length;data={rooms};}
 else if(url==='/business/hotel/storefront/upload')data={url:'/uploads/hotel/'+JSON.parse(config.data).filename};
 else if(url.endsWith('/room-setup')){const payload=JSON.parse(config.data);window.roomMediaCalls.push(payload);const room=property.roomTypes[0].rooms.find(r=>r.id===payload.roomId);room.mediaAssets=payload.media.map((m,i)=>({...m,id:'room-media-'+i,roomId:room.id}));data={room,rooms:[],category:property.roomTypes[0]};}
 else if(url==='/auth/me')data=user;
 else if(url==='/branches')data=[branch];
 else if(url==='/tenancy/current')data=business;
 else if(url==='/business/hotel/properties')data=new URLSearchParams(window.location.search).has('multi')?[property,{...property,id:'20000000-0000-4000-8000-000000000001',name:'Second QA Hotel'}]:[property];
 else if(url==='/business/hotel/properties/'+property.id)data=property;
 else if(url.endsWith('/extension-quote')) data={quoteId:'10000000-0000-4000-8000-000000000005',signature:'a'.repeat(64),expectedCheckOut:'2027-01-03',additionalNights:1,subtotal:'1000',discountTotal:'0',taxTotal:'0',feeTotal:'0',grandTotal:'1000',newGrandTotal:'3000'};
 else if(url.endsWith('/extend')){const payload=JSON.parse(config.data);booking={...booking,checkOut:payload.checkOut,nightsCount:3,grandTotal:3000,balanceAmount:2500};data=booking;}
 else if(url==='/business/hotel/room-setup/options')data={photoCategories:[{tag:'Bed',label:'Bed & sleeping area',hint:'Bed photos'},{tag:'Bathroom',label:'Bathroom',hint:'Bathroom photos'},{tag:'Balcony',label:'Balcony',hint:'Balcony photos'}],amenities:[{code:'WIFI',name:'Free Wi-Fi',category:'Essentials'},{code:'BALCONY',name:'Private balcony',category:'Outdoor'}]};
 else if(url==='/business/hotel/bookings')data=[booking];
 return {data,status:200,statusText:'OK',headers:{},config};
};
localStorage.clear();useAuthStore.getState().setAuth(user,'qa-only',null);useMockSessionStore.getState().setBusinessCategory(category);
const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
createRoot(document.getElementById('root')).render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[route]}><Routes><Route element={<AppShell/>}><Route path={route} element={<Dashboard defaultTab={defaultTab}/>}/></Route></Routes></MemoryRouter></QueryClientProvider>);
