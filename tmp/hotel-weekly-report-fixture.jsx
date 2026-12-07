
import React from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,Routes,Route,Navigate} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import '/src/index.css';
import AppShell from '/src/shared/components/layout/AppShell.jsx';
import HotelDashboard from '/src/modules/hotel/pages/HotelWeeklyReportPage.jsx';
import {reportWeek,shiftReportDate} from '/src/modules/hotel/utils/weeklyReport.js';
const category='HOTEL';
const Dashboard=HotelDashboard;
const route=category==='HOTEL'?'/hotel/weekly-report':category==='CAFE'?'/restaurant/dashboard':'/salon/dashboard';
import {useAuthStore} from '/src/shared/store/authStore.js';
import {useMockSessionStore} from '/src/shared/store/mockSessionStore.js';
import {httpClient} from '/src/core/api/httpClient.js';
const business={id:'10000000-0000-4000-8000-000000000001',name:'Weekly Report QA Hotel',category};
const user={id:'10000000-0000-4000-8000-000000000002',name:'QA Owner',email:'qa@example.invalid',business,businessId:business.id,businessCategory:category,membershipRole:'OWNER',memberships:[{business,role:'OWNER',businessId:business.id}]};
const branch={id:'10000000-0000-4000-8000-000000000003',businessId:business.id,business,name:business.name,isPrimary:true,city:'Test City'};
window.calls={};window.authStore=useAuthStore;
const property={id:business.id,name:'QA Hotel',rooms:[],roomTypes:[]};
const savedReport={"systemName": "HeyLane", "generatedAt": "2026-12-06T10:52:35.498Z", "property": {"id": "10000000-0000-4000-8000-000000000001", "name": "Weekly Report QA Hotel", "businessName": "Temporary extension QA", "address": "QA road, Test City, Odisha", "gstin": null}, "period": {"startDate": "2026-11-30", "endDate": "2026-12-06", "timeZone": "Asia/Kolkata", "isCurrentWeek": true}, "summary": {"revenue": 800.25, "expenses": 300.35, "refunds": 0, "netCash": 499.9, "roomsBooked": 2, "reservations": 1, "cancelledReservations": 0, "pendingReservations": 0, "bookingValue": 2000, "outstanding": 1500, "billed": 2000, "taxBilled": 0, "averageDailyRevenue": 114.32}, "daily": [{"date": "2026-11-30", "revenue": 500, "expenses": 100.15, "refunds": 0, "netCash": 399.85, "reservations": 0, "roomsBooked": 0, "future": false}, {"date": "2026-12-01", "revenue": 0, "expenses": 0, "refunds": 0, "netCash": 0, "reservations": 0, "roomsBooked": 0, "future": false}, {"date": "2026-12-02", "revenue": 0, "expenses": 0, "refunds": 0, "netCash": 0, "reservations": 1, "roomsBooked": 2, "future": false}, {"date": "2026-12-03", "revenue": 0, "expenses": 0, "refunds": 0, "netCash": 0, "reservations": 0, "roomsBooked": 0, "future": false}, {"date": "2026-12-04", "revenue": 0, "expenses": 0, "refunds": 0, "netCash": 0, "reservations": 0, "roomsBooked": 0, "future": false}, {"date": "2026-12-05", "revenue": 0, "expenses": 0, "refunds": 0, "netCash": 0, "reservations": 0, "roomsBooked": 0, "future": false}, {"date": "2026-12-06", "revenue": 300.25, "expenses": 200.2, "refunds": 0, "netCash": 100.05, "reservations": 0, "roomsBooked": 0, "future": false}], "paymentMethods": [{"name": "CASH", "amount": 500, "count": 1}, {"name": "UPI", "amount": 300.25, "count": 1}], "expenseCategories": [{"name": "UTILITIES", "amount": 300.35, "count": 2}], "bookingChannels": [{"name": "WALK_IN", "reservations": 1, "roomsBooked": 2}], "bookings": [{"id": "01a24afb-f2c2-72fc-adf0-32458a34a089", "date": "2026-12-02", "number": "BK-2026-8A34A089", "guest": "QA Guest", "status": "CHECKED_IN", "channel": "WALK_IN", "checkIn": "2027-01-01", "checkOut": "2027-01-03", "rooms": 2, "value": 2000, "outstanding": 1500}], "expenses": [{"id": "599ad924-e90a-499e-85bd-7c99521694dc", "date": "2026-11-30", "title": "QA saved expense", "category": "UTILITIES", "amount": 100.15, "method": "CASH", "vendor": ""}, {"id": "df858d00-937e-4a55-bb74-09641096aba0", "date": "2026-12-06", "title": "QA saved expense", "category": "UTILITIES", "amount": 200.2, "method": "CASH", "vendor": ""}], "payments": [{"id": "01a24afb-f2e4-7501-a602-f4493427889b", "date": "2026-11-30", "number": "BK-2026-8A34A089", "guest": "QA Guest", "method": "CASH", "amount": 500}, {"id": "fd658c85-d1b0-40f8-9461-ebcaa83df2c2", "date": "2026-12-06", "number": "BK-2026-8A34A089", "guest": "QA Guest", "method": "UPI", "amount": 300.25}], "refunds": []};
window.qaReport=savedReport;window.qaFailure=false;window.reportRequests=[];
window.bookingsCalls=[];
httpClient.defaults.adapter=async config=>{
 const url=config.url.split('?')[0];window.calls[url]=(window.calls[url]||0)+1;
 window.bookingsCalls.push({url,method:config.method,data:config.data});
 let data=[];
 if(url==='/auth/me')data=user;
 else if(url==='/branches')data=[branch];
 else if(url==='/tenancy/current')data=business;
 else if(url==='/business/hotel/properties')data=[property,{...property,id:'second',name:'Second QA Hotel'}];
 else if(url==='/business/hotel/weekly-report'){if(window.qaFailure)throw {response:{status:500,data:{message:'QA report unavailable'}},config};window.reportRequests.push(config.params);const week=reportWeek(config.params.date);data=structuredClone(savedReport);data.period={...data.period,startDate:week.start,endDate:week.end};if(config.params.propertyId==='second'){data.property={...data.property,id:'second',name:'Second QA Hotel'};}if(week.start!==savedReport.period.startDate){Object.keys(data.summary).forEach(key=>data.summary[key]=0);data.payments=[];data.expenses=[];data.bookings=[];data.refunds=[];data.paymentMethods=[];data.expenseCategories=[];data.bookingChannels=[];data.daily=Array.from({length:7},(_,i)=>({date:shiftReportDate(week.start,i),revenue:0,expenses:0,refunds:0,netCash:0,reservations:0,roomsBooked:0}));}}
 else if(url==='/business/hotel/properties/'+property.id)data=property;
 return {data,status:200,statusText:'OK',headers:{},config};
};
localStorage.clear();useAuthStore.getState().setAuth(user,'qa-only',null);useMockSessionStore.getState().setBusinessCategory(category);
const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
createRoot(document.getElementById('root')).render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[route]}><Routes><Route element={<AppShell/>}><Route path="/hotel/front-desk/guests" element={<Navigate to="/hotel/front-desk/bookings#hotel-guest-directory" replace />} /><Route path={route} element={<Dashboard defaultTab="bookings"/>}/></Route></Routes></MemoryRouter></QueryClientProvider>);
