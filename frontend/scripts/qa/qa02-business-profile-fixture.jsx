import React from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter, Routes, Route} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import '/src/index.css';
import Editor from '/src/modules/settings/pages/HeyLanePageEditor.jsx';
import {useAuthStore} from '/src/shared/store/authStore.js';
import {useMockSessionStore} from '/src/shared/store/mockSessionStore.js';
import {httpClient} from '/src/core/api/httpClient.js';
const mode = new URLSearchParams(location.search).get('mode') || 'CAFE';
const business={id:'10000000-0000-4000-8000-000000000001',name:mode==='HOTEL'?'Dummy Stays QA02':'Dummy Cafe QA02',category:mode==='empty'?'CAFE':mode};
const user={id:'10000000-0000-4000-8000-000000000002',name:'Dummy Owner',email:'qa@example.invalid',business,businessId:business.id,businessCategory:business.category,membershipRole:'OWNER',memberships:[{business,role:'OWNER',businessId:business.id}]};
const key='qa02-profile-'+mode;
let branch=JSON.parse(localStorage.getItem(key)||'null')||{id:'10000000-0000-4000-8000-000000000003',businessId:business.id,business,name:business.name,isPrimary:true,addressLine1:'Dummy Road',city:'Dummy',state:'Dummy',postalCode:'000000',metadata:{tagline:'Saved '+mode+' tagline',description:'Saved dummy profile details',coverPhotos:[],logoUrl:''}};
window.qa={uploads:[],patches:[],branch:()=>branch};
const originalFetch = window.fetch.bind(window);
window.fetch = (url, options) => String(url).startsWith('/__mobile-preview/status') ? Promise.resolve(new Response(JSON.stringify({state:'ready',revision:'qa02-fixture'}),{status:200,headers:{'content-type':'application/json'}})) : originalFetch(url, options);
httpClient.defaults.adapter=async config=>{
 const url=config.url.split('?')[0]; const body=typeof config.data==='string'?JSON.parse(config.data):config.data;
 let data=[];
 if(url==='/branches')data=[branch];
 if(url==='/auth/me')data=user;
 if(url==='/tenancy/current')data=business;
 if(url==='/business/hotel/storefront')data={};
 if(url==='/branches/upload-media'){
   window.qa.uploads.push(body);
   data=await(await fetch('/__qa/upload',{method:'POST',body:JSON.stringify(body)})).json();
 }
 if(url==='/branches/'+branch.id && config.method==='patch'){
   window.qa.patches.push(body);
   branch={...branch,...body,metadata:{...branch.metadata,...body.metadata}};
   localStorage.setItem(key,JSON.stringify(branch));data=branch;
 }
 return{data,status:200,statusText:'OK',headers:{},config};
};
useAuthStore.getState().setAuth(user,'dummy-only',null);
useMockSessionStore.getState().setBusinessCategory(business.category);
const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
createRoot(document.getElementById('root')).render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/settings/business']}><Routes><Route path="/settings/business" element={<Editor/>}/></Routes></MemoryRouter></QueryClientProvider>);
