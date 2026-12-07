import SearchPage from '/src/modules/settings/pages/CommandPalettePage.jsx';
import {useCafeThemeStore, CAFE_THEME_PRESETS} from '/src/shared/store/cafeThemeStore.js';

import React from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,Routes,Route,useLocation} from 'react-router-dom';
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
window.themeStore=useCafeThemeStore;window.themePresets=CAFE_THEME_PRESETS;
function Observer(){window.testPath=useLocation().pathname;return null;}
window.calls={};window.authStore=useAuthStore;
httpClient.defaults.adapter=async config=>{
 const url=config.url.split('?')[0];window.calls[url]=(window.calls[url]||0)+1;
 return {data:url==='/auth/me'?user:url==='/branches'?[branch]:url==='/business/hotel/properties'?[{id:business.id,name:business.name,rooms:[],roomTypes:[]}]:url==='/tenancy/current'?business:[],status:200,statusText:'OK',headers:{},config};
};
localStorage.clear();useAuthStore.getState().setAuth(user,'qa-only',null);useMockSessionStore.getState().setBusinessCategory(category);
const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
createRoot(document.getElementById('root')).render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/shared/command-palette']}><Observer/><Routes><Route element={<AppShell/>}><Route path="/shared/command-palette" element={<SearchPage/>}/><Route path={route} element={<Dashboard/>}/><Route path="*" element={<div>Destination screen</div>}/></Route></Routes></MemoryRouter></QueryClientProvider>);
