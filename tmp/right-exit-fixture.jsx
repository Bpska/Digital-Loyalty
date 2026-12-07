
import React from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,Routes,Route,useNavigate} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import '/src/index.css';
import AppShell from '/src/shared/components/layout/AppShell.jsx';
import SalonDashboard from '/src/modules/salon/pages/SalonDashboardPage.jsx';
import CafeDashboard from '/src/modules/restaurant/pages/RestaurantDashboardPage.jsx';
import HotelDashboard from '/src/modules/hotel/pages/HotelDashboardPage.jsx';
const category=new URLSearchParams(window.location.search).get('category') || 'CAFE';
const Dashboard=category==='HOTEL'?HotelDashboard:category==='CAFE'?CafeDashboard:SalonDashboard;
const route='/settings/staff-panels';
import {useAuthStore} from '/src/shared/store/authStore.js';
import {useMockSessionStore} from '/src/shared/store/mockSessionStore.js';
import {httpClient} from '/src/core/api/httpClient.js';
const business={id:'10000000-0000-4000-8000-000000000001',name:'Refresh QA Salon',category};
const user={id:'10000000-0000-4000-8000-000000000002',name:'QA Owner',email:'qa@example.invalid',business,businessId:business.id,businessCategory:category,membershipRole:'OWNER',memberships:[{business,role:'OWNER',businessId:business.id}]};
const branch={id:'10000000-0000-4000-8000-000000000003',businessId:business.id,business,name:business.name,isPrimary:true,city:'Test City'};
window.staffPanels=[];window.calls={};window.authStore=useAuthStore;
httpClient.defaults.adapter=async config=>{
 const url=config.url.split('?')[0];
 if(url==='/business/catalogue/categories')return {data:[{id:'qa-cat',name:'Hot Coffees'}],status:200,statusText:'OK',headers:{},config};
 if(url==='/tenancy/staff-panels/options')return {data:{sections:window.catalog,presets:{CASHIER:[category==='CAFE'?'billing-items':category==='SALON'?'salon-counter-pos':'finance-guest-bills'],MANAGER:[],STAFF:[]}},status:200,statusText:'OK',headers:{},config};
 if(url==='/tenancy/staff-panels'){if(config.method==='post'){window.savedPanel=JSON.parse(config.data);const {password,...saved}=window.savedPanel;window.staffPanels.push({...saved,id:'qa-panel'});}return {data:window.staffPanels,status:200,statusText:'OK',headers:{},config};}window.calls[url]=(window.calls[url]||0)+1;
 return {data:url==='/auth/me'?user:url==='/branches'?[branch]:url==='/business/hotel/properties'?[{id:business.id,name:business.name,rooms:[],roomTypes:[]}]:url==='/tenancy/current'?business:[],status:200,statusText:'OK',headers:{},config};
};
localStorage.clear();useAuthStore.getState().setAuth(user,'qa-only',null);useMockSessionStore.getState().setBusinessCategory(category);
import Panels from '/src/modules/settings/pages/CreateStaffPanelPage.jsx';
import {CAFE_NAV_MENUS,SALON_NAV_MENUS,HOTEL_NAV_MENUS} from '/src/shared/components/layout/CafeOwnerTopBar.jsx';
import {useCafeThemeStore} from '/src/shared/store/cafeThemeStore.js';
window.themeStore=useCafeThemeStore;
window.catalog=({CAFE:CAFE_NAV_MENUS,SALON:SALON_NAV_MENUS,HOTEL:HOTEL_NAV_MENUS})[category];
import Categories from '/src/modules/inventory/pages/AddCategoryPage.jsx';
import Items from '/src/modules/inventory/pages/AddItemPage.jsx';
import HotelDrawer from '/src/modules/hotel/components/HotelQuickActionDrawer.jsx';
function Observer(){window.navigateTest=useNavigate();return null;}
function Drawer(){const [open,setOpen]=React.useState(true);return <HotelDrawer isOpen={open} onClose={()=>setOpen(false)} booking={{id:'qa-booking',guestName:'QA Guest',roomNumber:'101'}}/>;}
const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
createRoot(document.getElementById('root')).render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[route]}><Observer/><Routes><Route element={<AppShell/>}><Route path="/inventory/categories" element={<Categories/>}/><Route path="/inventory/items/new" element={<Items/>}/><Route path="/hotel/qa-drawer" element={<Drawer/>}/><Route path={route} element={<Panels/>}/></Route></Routes></MemoryRouter></QueryClientProvider>);
