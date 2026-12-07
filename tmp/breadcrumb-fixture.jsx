import React from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,Routes,Route,useLocation,useNavigate} from 'react-router-dom';
import '/src/index.css';
import AppShell from '/src/shared/components/layout/AppShell.jsx';
import AddService from '/src/modules/salon/pages/SalonAddServicePage.jsx';
import Booking from '/src/modules/salon/pages/SalonCustomerBookingPage.jsx';
import {SALON_NAV_MENUS} from '/src/shared/components/layout/CafeOwnerTopBar.jsx';
import {useAuthStore} from '/src/shared/store/authStore.js';
import {useMockSessionStore} from '/src/shared/store/mockSessionStore.js';
import {setStoredNavbarPosition} from '/src/shared/hooks/useNavbarPosition.js';
import {httpClient} from '/src/core/api/httpClient.js';
const user={id:'qa',name:'Salon Owner',businessId:'qa-business',membershipRole:'OWNER',business:{id:'qa-business',category:'SALON',name:'Studio Bloom Salon'}};
useAuthStore.setState({user,fetchCurrentUser:async()=>{}});
useMockSessionStore.setState({businessCategory:'SALON',checkAccess:()=>({allowed:true}),loadBranches:async()=>{}});
window.menus=SALON_NAV_MENUS;window.setNav=setStoredNavbarPosition;
httpClient.defaults.adapter=async config=>({data:config.url==='/branches'?[{id:'qa-branch',name:'Studio Bloom Salon',isPrimary:true,business:user.business}]:config.url.includes('/directory')?[]:config.url.includes('/vibe')?{reviews:[]}:[],status:200,statusText:'OK',headers:{},config});
function Page(){const location=useLocation();const navigate=useNavigate();window.go=navigate;window.path=location.pathname;return location.pathname==='/salon/services/new'?<AddService/>:location.pathname==='/salon/book'?<Booking/>:<section className="rounded-2xl border border-slate-200 bg-white p-6"><h1 className="text-2xl font-bold">Business workspace</h1><p className="mt-3 text-slate-500">Content for {location.pathname}</p></section>;}
createRoot(document.getElementById('root')).render(<MemoryRouter initialEntries={['/salon/book']}><Routes><Route element={<AppShell/>}><Route path="*" element={<Page/>}/></Route></Routes></MemoryRouter>);
