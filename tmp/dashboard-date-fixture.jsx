
import React from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,Routes,Route} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import '/src/index.css';
import AppShell from '/src/shared/components/layout/AppShell.jsx';
import SalonDashboard from '/src/modules/salon/pages/SalonDashboardPage.jsx';
import CafeDashboard from '/src/modules/restaurant/pages/RestaurantDashboardPage.jsx';
import HotelDashboard from '/src/modules/hotel/pages/HotelDashboardPage.jsx';
const category=new URLSearchParams(window.location.search).get('category') || 'SALON';
const Dashboard=category==='HOTEL'?HotelDashboard:category==='CAFE'?CafeDashboard:SalonDashboard;
const route=category==='HOTEL'?'/hotel/dashboard':category==='CAFE'?'/restaurant/dashboard':'/salon/dashboard';
import {useAuthStore} from '/src/shared/store/authStore.js';
import {useMockSessionStore} from '/src/shared/store/mockSessionStore.js';
import {httpClient} from '/src/core/api/httpClient.js';
const business={id:'10000000-0000-4000-8000-000000000001',name:'Refresh QA Salon',category};
const user={id:'10000000-0000-4000-8000-000000000002',name:'QA Owner',email:'qa@example.invalid',business,businessId:business.id,businessCategory:category,membershipRole:'OWNER',memberships:[{business,role:'OWNER',businessId:business.id}]};
const branch={id:'10000000-0000-4000-8000-000000000003',businessId:business.id,business,name:business.name,isPrimary:true,city:'Test City'};
window.calls={};window.authStore=useAuthStore;

const rows=[{id:'a',customerName:'Client One',serviceId:'service-a',serviceName:'First Service',amount:120,bookingDate:'2026-11-01',bookingTime:'11:00 AM',status:'COMPLETED',paymentStatus:'PAID',customerPhone:'9000000000',createdAt:'2026-11-01T06:00:00Z'}, {id:'b',customerName:'Client Two',serviceId:'service-b',serviceName:'Second Service',amount:360,bookingDate:'2026-11-02',bookingTime:'12:00 PM',status:'COMPLETED',paymentStatus:'PAID',customerPhone:'9000000001',createdAt:'2026-11-02T06:00:00Z'}];
const hotelRows=rows.map(row=>({...row,status:'CHECKED_OUT',guestName:row.customerName,bookingNumber:row.id,totalAmount:row.amount,paidAmount:row.amount,checkIn:row.bookingDate+'T09:00:00+05:30',checkOut:row.bookingDate+'T18:00:00+05:30',rooms:[{roomType:{name:row.serviceName}}]}));
window.requestDates=[];
httpClient.defaults.adapter=async config=>{
 const url=config.url.split('?')[0];window.calls[url]=(window.calls[url]||0)+1;
 let data=[];
 if(url==='/auth/me')data=user;
 else if(url==='/branches')data=[branch];
 else if(url==='/tenancy/current')data=business;
 else if(url==='/business/salon/bookings')data=rows;
 else if(url==='/business/hotel/bookings')data=hotelRows;
 else if(url==='/business/hotel/properties')data=[{id:business.id,name:business.name,rooms:[],roomTypes:[]}];
 else if(url==='/business/hotel/operations/dashboard')data={stats:{todayRevenue:999,totalRooms:2},rooms:[],revenueDays:[{revenue:999}]};
 else if(url==='/business/restaurant/dashboard'){
  const date=config.params?.date;window.requestDates.push(date);const docs=rows.filter(row=>row.bookingDate===date);const sales=docs.reduce((sum,row)=>sum+row.amount,0);const categories={total:sales,items:docs.map(row=>({name:row.serviceName,amount:row.amount,pct:100}))};
  data={kpis:{todaySales:sales,yesterdaySales:0,thisWeekSales:sales,allTimeSales:480,salesGrowthPct:0,sparkline7d:[0,0,0,0,0,0,sales],todayOrders:docs.length,thisWeekOrders:docs.length,allTimeOrders:2,ordersGrowthPct:0,totalCustomers:docs.length,customersGrowthPct:0,todayAov:sales,allTimeAov:240,aovGrowthPct:0,tableOccupancyPct:0,occupiedTables:0,availableTables:0,reservedTables:0,totalTables:0,activeMenuItems:0,availableMenuItems:0,allMenuAvailable:false},categorySales:{today:categories,thisWeek:categories,allTime:{total:480,items:[{name:'Full history',amount:480,pct:100}]}},glance:{today:{grossSales:sales,netRevenue:sales,totalExpenses:0,grossProfit:sales,profitMarginPct:100}},topSellingItems:{today:docs.map(row=>({id:row.id,name:row.serviceName,revenue:row.amount,qty:1,orders:1})),allTime:rows.map(row=>({id:row.id,name:row.serviceName,revenue:row.amount,qty:1,orders:1}))},recentOrders:docs.map(row=>({id:row.id,orderNo:row.id,amount:row.amount,status:'Completed',type:'Dine-in',createdAt:row.createdAt,itemSummary:row.serviceName}))};
 }
 return {data,status:200,statusText:'OK',headers:{},config};
};
localStorage.clear();useAuthStore.getState().setAuth(user,'qa-only',null);useMockSessionStore.getState().setBusinessCategory(category);
const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
createRoot(document.getElementById('root')).render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[route]}><Routes><Route element={<AppShell/>}><Route path={route} element={<Dashboard/>}/></Route></Routes></MemoryRouter></QueryClientProvider>);
