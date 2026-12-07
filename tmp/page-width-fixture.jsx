import React from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,Routes,Route,useLocation,useNavigate} from 'react-router-dom';
import '/src/index.css';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import AppShell from '/src/shared/components/layout/AppShell.jsx';
import {CAFE_NAV_MENUS,HOTEL_NAV_MENUS} from '/src/shared/components/layout/CafeOwnerTopBar.jsx';
import {useAuthStore} from '/src/shared/store/authStore.js';
import {useMockSessionStore} from '/src/shared/store/mockSessionStore.js';
import {setStoredNavbarPosition} from '/src/shared/hooks/useNavbarPosition.js';
import {httpClient} from '/src/core/api/httpClient.js';
const category=new URLSearchParams(location.search).get('category') || 'SALON';
const user={id:'qa',name:'Business Owner',businessId:'qa-business',membershipRole:'OWNER',business:{id:'qa-business',category,name:category==='HOTEL'?'Harbor House Hotel':'Bloom Cafe'}};
useAuthStore.setState({user,fetchCurrentUser:async()=>{}});
useMockSessionStore.setState({businessCategory:category,checkAccess:()=>({allowed:true}),loadBranches:async()=>{}});
window.menus=category==='HOTEL'?HOTEL_NAV_MENUS:CAFE_NAV_MENUS;window.setNav=setStoredNavbarPosition;
setStoredNavbarPosition('top');
const property={id:'property-qa',businessId:'qa-business',name:'Harbor House Hotel',checkInTime:'15:00',checkOutTime:'11:00',latitude:20.3,longitude:85.8};
const branch={id:'branch-qa',name:user.business.name,business:user.business,isPrimary:true,addressLine1:'Main Road',city:'Bhubaneswar',state:'Odisha',postalCode:'751024',metadata:{openingHours:{}}};
useMockSessionStore.setState({branches:[branch],activeBranchId:branch.id});
httpClient.defaults.adapter=async config=>{
 const url=config.url;let data=[];
 if(url==='/branches')data=[branch];
 if(url==='/auth/me')data=user;
 if(url==='/business/setup/tax')data={registration:'UNREGISTERED',configured:false,defaultGstRate:0,priceIncludesTax:false};
 if(url.includes('/vibe'))data={overallScore:4.8,totalReviews:0,reviews:[]};
 if(url==='/business/hotel/properties')data=[property];
 if(url==='/business/hotel/properties/property-qa')data={...property,roomTypes:[]};
 if(url==='/business/hotel/storefront')data={property,profile:{},media:[]};
 if(url.includes('operations/dashboard'))data={stats:{},rooms:[],arrivals:[],departures:[],inHouse:[]};
 if(url==='/business/restaurant/dashboard')data={recentOrders:[],inventoryAlerts:[]};
 if(url==='/business/salon/services')data=[{id:'service-qa',name:'Signature haircut',category:'Hair Care & Styling',gender:'Unisex',durationMinutes:45,price:500,payableAmount:500,status:'AVAILABLE',includedItems:[],media:[]}];
 if(url.includes('/staff')&&!url.includes('/salon/'))data={members:[],invites:[]};
 return {data,status:200,statusText:'OK',headers:{},config};
};
const modules=import.meta.glob('/src/modules/**/pages/*.jsx');
const components={};
class Boundary extends React.Component{state={error:null};static getDerivedStateFromError(error){return {error:error.message}}render(){return this.state.error?<div data-qa-error>{this.state.error}</div>:this.props.children;}}
function Page(){
 const location=useLocation();const navigate=useNavigate();
 window.go=navigate;window.path=location.pathname;
 window.selectView=(view,path)=>navigate(path+'?qaView='+encodeURIComponent(view));
 const view=new URLSearchParams(location.search).get('qaView')||'salon/pages/SalonAllServicesPage.jsx';
 const key='/src/modules/'+view;
 const Component=components[key]||(components[key]=React.lazy(modules[key]));
 return <Boundary key={view}><React.Suspense fallback={<div data-qa-loading>Loading page...</div>}><div data-qa-view={view} className="w-full min-w-0"><Component/></div></React.Suspense></Boundary>;
}
const queryClient=new QueryClient({defaultOptions:{queries:{retry:false}}});
createRoot(document.getElementById('root')).render(<QueryClientProvider client={queryClient}><MemoryRouter initialEntries={[category==='HOTEL'?'/hotel/dashboard':category==='CAFE'?'/restaurant/dashboard':'/salon/services']}><Routes><Route element={<AppShell/>}><Route path="*" element={<Page/>}/></Route></Routes></MemoryRouter></QueryClientProvider>);
