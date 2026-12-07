import React from 'react';import {createRoot} from 'react-dom/client';import {BrowserRouter} from 'react-router-dom';
import '/src/index.css';import AccountProfilePage from '/src/modules/settings/pages/AccountProfilePage.jsx';import {settingsApi} from '/src/modules/settings/api/settingsApi.js';import {useAuthStore} from '/src/shared/store/authStore.js';
const params=new URLSearchParams(location.search);const category=params.get('business')||'HOTEL';const count=Number(params.get('count')??7);const user={id:'owner-'+category,name:'Test Owner',email:'owner@example.com',business:{id:'business-'+category,name:'Test '+category,category}};
useAuthStore.setState({user,fetchCurrentUser:async()=>{},logout:async()=>{}});
settingsApi.getMyAccount=async()=>({...user,memberships:[{role:'OWNER',business:user.business}]});
settingsApi.getSessions=async()=>Array.from({length:count},(_,index)=>({id:'session-'+index,platform:'WEB',userAgent:'Browser session '+(index+1),ipAddress:'127.0.0.1',lastUsedAt:'2026-12-06T10:00:00Z'}));
settingsApi.changePassword=async()=>{throw Error('Password updates are not part of this visual check');};
createRoot(document.getElementById('root')).render(<BrowserRouter><AccountProfilePage/></BrowserRouter>);
