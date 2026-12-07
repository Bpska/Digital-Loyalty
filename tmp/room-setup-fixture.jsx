import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import '/src/index.css';
import RoomSetupDialog from '/src/modules/hotel/components/RoomSetupDialog.jsx';
import {hotelApi} from '/src/modules/hotel/api/hotelApi.js';
const photoCategories=['Room Photo','Bed','Bathroom','Balcony','Living Area','Workspace','View','Kitchenette','Entrance'].map(tag=>({tag,label:tag==='Room Photo'?'Room overview':tag,hint:'Show guests this part of the room.'}));
const amenities=[{code:'WIFI',name:'Free Wi-Fi',category:'Room essentials'},{code:'AIR_CONDITIONING',name:'Air conditioning',category:'Room essentials'},{code:'BATHTUB',name:'Bathtub',category:'Bathroom'},{code:'BALCONY',name:'Private balcony',category:'Outdoor & accessibility'}];
window.uploads=[];window.saves=[];
hotelApi.getRoomSetupOptions=async()=>({photoCategories,amenities});
hotelApi.uploadMediaFile=async(data,name)=>{window.uploads.push({data,name});return {data:{url:'/uploads/hotel/'+name}};};
hotelApi.saveRoomSetup=async(id,payload,key)=>{window.saves.push({id,payload,key});return {data:{rooms:payload.numbers.map(number=>({number})),category:{...window.type,amenities:payload.amenityCodes.map(code=>({amenity:amenities.find(a=>a.code===code)})),mediaAssets:payload.media.map((m,i)=>({...m,id:m.id||'media-'+i}))}}};};
window.type={id:'type-1',name:'Deluxe Double',bedType:'King bed',maxAdults:2,maxChildren:1,maxOccupancy:3,amenities:[],mediaAssets:[]};
function Fixture(){const[open,setOpen]=useState(true);const[editing,setEditing]=useState(false);const[type,setType]=useState(window.type);return <main style={{padding:30}}><button onClick={()=>{setEditing(true);setOpen(true);}}>Edit saved category</button>{open&&<RoomSetupDialog propertyId="property-1" roomTypes={[type]} existingRooms={[]} editing={editing} onClose={()=>setOpen(false)} onSaved={result=>{window.type=result.category;setType(result.category);}} onAddCategory={()=>{}}/>}</main>}
createRoot(document.getElementById('root')).render(<Fixture/>);
