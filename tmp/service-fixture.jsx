import React from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,Routes,Route} from 'react-router-dom';
import '/src/index.css';
import Add from '/src/modules/salon/pages/SalonAddServicePage.jsx';
import All from '/src/modules/salon/pages/SalonAllServicesPage.jsx';
import {httpClient} from '/src/core/api/httpClient.js';
window.services=[];window.calls=[];window.failSave=false;
httpClient.defaults.adapter=async config=>{
 window.calls.push({url:config.url,method:config.method,data:config.data?JSON.parse(config.data):null});
 const body=config.data?JSON.parse(config.data):{};
 let data={};
 if(config.url.endsWith('/media/upload')) data={url:'http://127.0.0.1:5183/salon_interior_illustration.png',kind:'IMAGE',name:body.fileName};
 else if(config.method==='get') data=window.services.map(s=>({...s}));
 else if(config.method==='post'){if(window.failSave)throw Error('Save failed');data={...body,id:'service-1',payableAmount:body.price*1.18};window.services.push(data);}
 else if(config.method==='patch'){
  if(window.failSave)throw Error('Save failed');
  const service=window.services.find(s=>config.url.includes(s.id));
  data={...service,...body};if(config.url.endsWith('/toggle'))data.status=service.status==='AVAILABLE'?'UNAVAILABLE':'AVAILABLE';
  window.services=window.services.map(s=>s.id===data.id?data:s);
 } else if(config.method==='delete'){window.services=[];data={success:true};}
 return {data,status:200,statusText:'OK',headers:{},config};
};
createRoot(document.getElementById('root')).render(<MemoryRouter initialEntries={['/salon/services/new']}><Routes><Route path="/salon/services/new" element={<Add/>}/><Route path="/salon/services" element={<All/>}/></Routes></MemoryRouter>);
