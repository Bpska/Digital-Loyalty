
import React from 'react'; import { createRoot } from 'react-dom/client'; import { BrowserRouter } from 'react-router-dom';
import '/src/index.css'; import Editor from '/src/modules/settings/pages/HeyLanePageEditor.jsx';
import { httpClient } from '/src/core/api/httpClient.js'; import { useAuthStore } from '/src/shared/store/authStore.js';
const qaCategory=new URLSearchParams(location.search).get('business')||'HOTEL';const qaName=qaCategory==='CAFE'?'Harbor Cafe':qaCategory==='SALON'?'Harbor Salon':'Harbor Hotel';
const user = { id:'qa', businessId:'qa', phone:'+919876543210', business:{ id:'qa', name:qaName, category:qaCategory }};
useAuthStore.setState({user, fetchCurrentUser:async()=>{}});
window.saved = null;window.qaRequests=[];window.previewMessages=[];window.addEventListener("message",event=>{try{const data=JSON.parse(event.data);if(data.channel==="heylane.owner-preview")window.previewMessages.push(data);}catch{}});
httpClient.defaults.adapter = async config => {
 window.qaRequests.push({method:config.method,url:config.url,data:config.data});let data = {};
 if (config.url === '/branches') data = [{id:'qa-branch', name:qaName, business:user.business, isPrimary:true, addressLine1:'Patia Main Road', city:'Bhubaneswar', state:'Odisha', postalCode:'751024', latitude:20.3539, longitude:85.8203, metadata:{tagline:'Your everyday beauty ritual',description:'Hair, beauty and wellness in a calm, welcoming space.',coverPhotos:['http://127.0.0.1:5188/salon_interior_illustration.png'], openingHours:Object.fromEntries(['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map(day=>[day,{open:'09:00',close:'21:00',closed:day==='Sunday'}]))}}];
 if(config.url==='/business/hotel/storefront')data={property:{id:'qa-hotel',name:qaName,checkInTime:'14:00',checkOutTime:'11:00'},profile:{},media:[]};
 if(config.url==='/business/hotel/properties')data=[{id:'qa-hotel',businessId:'qa',branchId:'qa-branch'}];
 if(config.url==='/public/hotels/properties/qa-hotel/rooms')data={id:'qa-hotel',roomTypes:[{id:'deluxe-qa',name:'Deluxe Room',description:'A real saved room in the preview fixture',basePrice:1400,bedType:'Queen',maxAdults:2,maxOccupancy:3,mediaAssets:[{url:'http://127.0.0.1:5188/salon_interior_illustration.png',tag:'Bedroom'}],amenities:[{name:'Free Wi-Fi'}]}]};
 if(config.url.startsWith('/customer/salon/services'))data=[{id:'service-qa',name:'Signature Cut',category:'Hair Care',description:'Saved salon service',gender:'Unisex',durationMinutes:35,price:450,payableAmount:450,media:[{url:'http://127.0.0.1:5188/salon_interior_illustration.png',kind:'IMAGE'}]}];
 if(config.url.startsWith('/customer/dining/'))data={businessId:'qa',branchId:'qa-branch',businessName:qaName,tableId:'qa-table',tableNumber:'Table 1',totalVisits:0,visitingHistory:[],items:[{id:'latte-qa',variantId:'latte-qa',name:'Signature Latte',category:'Coffee',categoryId:'coffee',price:120,isAvailable:true,isVeg:true,description:'Saved cafe item',imageUrl:'http://127.0.0.1:5188/salon_interior_illustration.png',galleryImages:['http://127.0.0.1:5188/salon_interior_illustration.png']}]};
 if(config.url.startsWith('/customer/coupons'))data={items:[]};
 if (config.url.includes('vibe')) data={overallScore:4.8,totalReviews:12,recommendationRate:98,reviews:[{guestName:'Priya',rating:5,comment:'Lovely service.'}]};
 if (config.url.includes('upload-media')) {window.uploaded=JSON.parse(config.data);data={url:'/uploads/qa-logo.png'};}
 if (config.method==='patch' && config.url.includes('/branches/')) {window.saved=JSON.parse(config.data);data={id:'qa-branch'};}
 return {data,status:200,statusText:'OK',headers:{},config};
};
createRoot(document.getElementById('root')).render(<BrowserRouter><Editor /></BrowserRouter>);