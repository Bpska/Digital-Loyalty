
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
const route='/inventory/items/new';
import {useAuthStore} from '/src/shared/store/authStore.js';
import {useMockSessionStore} from '/src/shared/store/mockSessionStore.js';
import {httpClient} from '/src/core/api/httpClient.js';
const business={id:'10000000-0000-4000-8000-000000000001',name:'Refresh QA Salon',category};
const user={id:'10000000-0000-4000-8000-000000000002',name:'QA Owner',email:'qa@example.invalid',business,businessId:business.id,businessCategory:category,membershipRole:'OWNER',memberships:[{business,role:'OWNER',businessId:business.id}]};
const branch={id:'10000000-0000-4000-8000-000000000003',businessId:business.id,business,name:business.name,isPrimary:true,city:'Test City'};
window.savedCategories=[];window.calls={};window.authStore=useAuthStore;
httpClient.defaults.adapter=async config=>{
 const url=config.url.split('?')[0];
 if(url==='/business/catalogue/categories')return {data:[{id:'qa-category',name:'Hot Coffees',details:{code:'CAT-COFF'}}],status:200,statusText:'OK',headers:{},config};
 if(url==='/business/catalogue/setup')return {data:{units:[{id:'qa-unit',code:'PCS'}]},status:200,statusText:'OK',headers:{},config};
 if(url==='/business/restaurant/setup')return {data:{stations:[{id:'qa-station'}]},status:200,statusText:'OK',headers:{},config};
 if(url==='/business/catalogue/items'){
  if(config.method==='post'){window.savedItemPayload=JSON.parse(config.data);window.savedCategories.push({id:'qa-item',...window.savedItemPayload,variants:[{attributes:{menu:window.savedItemPayload.menuDetails},prices:[{price:120}]}]});}
  return {data:config.method==='post'?{id:'qa-item'}:window.savedCategories,status:200,statusText:'OK',headers:{},config};
 }
 return {data:url==='/auth/me'?user:url==='/branches'?[branch]:url==='/business/hotel/properties'?[{id:business.id,name:business.name,rooms:[],roomTypes:[]}]:url==='/tenancy/current'?business:[],status:200,statusText:'OK',headers:{},config};
};
localStorage.clear();useAuthStore.getState().setAuth(user,'qa-only',null);useMockSessionStore.getState().setBusinessCategory(category);
import CategoryPage from '/src/modules/inventory/pages/AddItemPage.jsx';
import {useCafeThemeStore} from '/src/shared/store/cafeThemeStore.js';
window.themeStore=useCafeThemeStore;
const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
createRoot(document.getElementById('root')).render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[route]}><Routes><Route element={<AppShell/>}><Route path={route} element={<CategoryPage/>}/></Route></Routes></MemoryRouter></QueryClientProvider>);
