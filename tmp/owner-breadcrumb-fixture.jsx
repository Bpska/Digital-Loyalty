import React from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,Routes,Route,useLocation,useNavigate} from 'react-router-dom';
import '/src/index.css';
import AppShell from '/src/shared/components/layout/AppShell.jsx';
import {CAFE_NAV_MENUS,HOTEL_NAV_MENUS} from '/src/shared/components/layout/CafeOwnerTopBar.jsx';
import {useAuthStore} from '/src/shared/store/authStore.js';
import {useMockSessionStore} from '/src/shared/store/mockSessionStore.js';
import {setStoredNavbarPosition} from '/src/shared/hooks/useNavbarPosition.js';
import {httpClient} from '/src/core/api/httpClient.js';
const category=new URLSearchParams(location.search).get('category') || 'CAFE';
const user={id:'qa',name:'Business Owner',businessId:'qa-business',membershipRole:'OWNER',business:{id:'qa-business',category,name:category==='HOTEL'?'Harbor House Hotel':'Bloom Cafe'}};
useAuthStore.setState({user,fetchCurrentUser:async()=>{}});
useMockSessionStore.setState({businessCategory:category,checkAccess:()=>({allowed:true}),loadBranches:async()=>{}});
window.menus=category==='HOTEL'?HOTEL_NAV_MENUS:CAFE_NAV_MENUS;window.setNav=setStoredNavbarPosition;
setStoredNavbarPosition('top');
httpClient.defaults.adapter=async config=>({data:config.url==='/branches'?[{id:'qa-branch',name:user.business.name,isPrimary:true,business:user.business}]:config.url.includes('/vibe')?{reviews:[]}:[],status:200,statusText:'OK',headers:{},config});
function Page(){const location=useLocation();window.go=useNavigate();window.path=location.pathname;return <section className="rounded-2xl border border-slate-200 bg-white p-6"><h1 className="text-2xl font-bold">Business workspace</h1><p className="mt-3 text-slate-500">{location.pathname}</p></section>;}
createRoot(document.getElementById('root')).render(<MemoryRouter initialEntries={[category==='HOTEL'?'/hotel/front-desk/check-in':'/inventory/items/new']}><Routes><Route element={<AppShell/>}><Route path="*" element={<Page/>}/></Route></Routes></MemoryRouter>);
