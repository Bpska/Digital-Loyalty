import RoomManagement from '/src/modules/hotel/pages/RoomManagementPage.jsx';
import PricingRevenue from '/src/modules/hotel/pages/PricingRevenueSuitePage.jsx';
import FinanceAccounts from '/src/modules/hotel/pages/FinanceAccountsSuitePage.jsx';

import React from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,Routes,Route,useLocation} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import '/src/index.css';
import AppShell from '/src/shared/components/layout/AppShell.jsx';
import SalonDashboard from '/src/modules/salon/pages/SalonDashboardPage.jsx';
import CafeDashboard from '/src/modules/restaurant/pages/RestaurantDashboardPage.jsx';
import HotelDashboard from '/src/modules/hotel/pages/FrontDeskSuitePage.jsx';
const category='HOTEL';
const page=new URLSearchParams(window.location.search).get('page')||'rooms';
const Dashboard=HotelDashboard;
const defaultTab='revenue-dashboard';
const route='/hotel/front-desk/revenue-dashboard';
import {useAuthStore} from '/src/shared/store/authStore.js';
import {useMockSessionStore} from '/src/shared/store/mockSessionStore.js';
import {httpClient} from '/src/core/api/httpClient.js';
const business={id:'10000000-0000-4000-8000-000000000001',name:'Harbour Hotel',category};
const user={id:'10000000-0000-4000-8000-000000000002',name:'QA Owner',email:'qa@example.invalid',business,businessId:business.id,businessCategory:category,membershipRole:'OWNER',memberships:[{business,role:'OWNER',businessId:business.id}]};
const branch={id:'10000000-0000-4000-8000-000000000003',businessId:business.id,business,name:business.name,isPrimary:true,city:'Test City'};
window.calls={};window.authStore=useAuthStore;
const property={id:business.id,name:'Harbour Hotel',rooms:[],roomTypes:[{id:'deluxe',name:'Deluxe',totalRooms:2,maxAdults:2,maxOccupancy:2,baseOccupancy:2,rooms:[]}]};
const secondProperty={...property,id:'20000000-0000-4000-8000-000000000001',name:'Second QA Hotel',roomTypes:[{id:'suite',name:'Suite',totalRooms:1,maxAdults:2,maxOccupancy:2,baseOccupancy:2,rooms:[]}]};
window.revenueCalls=[];window.lastCsv='';window.printed=false;window.print=()=>{window.printed=true;};const createBlobUrl=URL.createObjectURL;URL.createObjectURL=blob=>{blob.text().then(text=>{window.lastCsv=text;});return createBlobUrl(blob);};HTMLAnchorElement.prototype.click=function(){if(this.download){window.downloadName=this.download;return;}};
let booking={id:'10000000-0000-4000-8000-000000000004',bookingNumber:'HTL-QA-001',propertyId:property.id,guestName:'QA Guest',guestPhone:'9876543210',checkIn:'2027-01-01',checkOut:'2027-01-03',nightsCount:2,status:'CONFIRMED',channel:'APP',grandTotal:2000,paidAmount:500,balanceAmount:1500,createdAt:'2026-12-04',rooms:[{adults:2,assignment:{room:{number:'101',roomType:{name:'Deluxe Double'}}}}]};
window.bookingsCalls=[];
httpClient.defaults.adapter=async config=>{
 const url=config.url.split('?')[0];window.calls[url]=(window.calls[url]||0)+1;
 window.bookingsCalls.push({url,method:config.method,data:config.data});
 let data=[];
 if(url==='/business/hotel/revenue-analytics'||url==='/business/hotel/front-desk/revenue-analytics'){
 const params=config.params||{};window.revenueCalls.push({...params,url});const start=params.startDate||new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date());const end=params.endDate||start;const count=Math.round((Date.parse(end)-Date.parse(start))/86400000)+1;const amount=params.roomTypeId?300:count===1?600:count*600;
 const daily=Array.from({length:count},(_,i)=>{const date=new Date(Date.parse(start)+i*86400000).toISOString().slice(0,10);return {date,day:date,dayLabel:date,shortDay:date.slice(5),label:date.slice(5),revenue:amount/count,roomRevenue:500,otherRevenue:100,taxRevenue:20,bookings:1,bookingsCount:1};});
 data={period:{startDate:start,endDate:end,dayCount:count},summary:{selectedRevenue:amount,previousRevenue:300,totalRoomRevenue:count*500,totalOtherRevenue:count*100,totalTaxRevenue:20,totalDiscounts:0,totalExpenses:0,netOperatingResult:amount,occupancyRate:50,occupiedNights:count,availableNights:count*2,totalRooms:2,occupiedRooms:1,totalBookingsCount:1,adr:1000,revpar:500,revGrowthPct:100,adrGrowthPct:10,revparGrowthPct:5,occupancyGrowthPct:5},dailyTrend:daily,hourlyTrend:Array.from({length:24},(_,hour)=>({label:`${hour%12||12} ${hour<12?'AM':'PM'}`,revenue:hour===9||hour===17?amount/2:0})),monthlyTrend:[{shortMonth:start.slice(0,7),monthLabel:start.slice(0,7),revenue:amount,expenses:0,netProfit:amount}],roomTypeBreakdown:[{...property.roomTypes[0],revenue:amount,bookingsCount:1,avgRate:amount}],bookingSources:[{source:'APP',count:1,totalValue:amount,collected:amount,cancelled:0,sharePct:100,avgBookingValue:amount}],recentTransactions:[{id:'payment',date:end,time:'10:00 AM',bookingNumber:'HTL-QA-1',guestName:'QA "Guest"',guestPhone:'9876543210',roomCategory:'Deluxe',roomCategoryId:'deluxe',roomNumber:'101',amount,method:'CASH',reference:'QA',channel:'APP',status:'SUCCESS'}]};
 }else if(url==='/business/hotel/room-pricing')data=config.params?.propertyId===secondProperty.id?secondProperty.roomTypes:property.roomTypes;
 else if(url==='/business/hotel/properties/'+secondProperty.id)data=secondProperty;
 else if(url==='/auth/me')data=user;
 else if(url==='/branches')data=[branch];
 else if(url==='/tenancy/current')data=business;
 else if(url==='/business/hotel/properties')data=new URLSearchParams(window.location.search).has('multi')?[property,secondProperty]:[property];
 else if(url==='/business/hotel/properties/'+property.id)data=property;
 else if(url.endsWith('/extension-quote')) data={quoteId:'10000000-0000-4000-8000-000000000005',signature:'a'.repeat(64),expectedCheckOut:'2027-01-03',additionalNights:1,subtotal:'1000',discountTotal:'0',taxTotal:'0',feeTotal:'0',grandTotal:'1000',newGrandTotal:'3000'};
 else if(url.endsWith('/extend')){const payload=JSON.parse(config.data);booking={...booking,checkOut:payload.checkOut,nightsCount:3,grandTotal:3000,balanceAmount:2500};data=booking;}
 else if(url==='/business/hotel/bookings')data=[booking];
 return {data,status:200,statusText:'OK',headers:{},config};
};
localStorage.clear();useAuthStore.getState().setAuth(user,'qa-only',null);useMockSessionStore.getState().setBusinessCategory(category);
function RouteMarker(){const location=useLocation();window.routePath=location.pathname;return null;}
const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
createRoot(document.getElementById('root')).render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[route]}><RouteMarker/><Routes><Route element={<AppShell/>}><Route path={route} element={<Dashboard defaultTab={defaultTab}/>}/><Route path="/hotel/dashboard/revenue" element={<PricingRevenue unifiedRevenue defaultTab="dashboard" activeTabOverride="dashboard"/>}/></Route></Routes></MemoryRouter></QueryClientProvider>);
