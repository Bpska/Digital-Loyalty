import { api } from './api';
import { createSecureId } from '@/shared/utils/secureId';
const KEY='logisaar.offline.sales.v1';
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch{return []}};
const write=(items)=>localStorage.setItem(KEY,JSON.stringify(items));
export const pendingOfflineSales=()=>read().length;
export const queueOfflineSale=(payload,id=createSecureId())=>{const items=read();items.push({id,payload,occurredAt:new Date().toISOString(),status:'PENDING'});write(items);return id};
export async function syncOfflineSales(){
  if(!navigator.onLine)return {synced:0,pending:read().length};
  const items=read();let synced=0;const pending=[];
  for(const item of items){try{await api.post('/business/sales/finalize',item.payload,{headers:{'Idempotency-Key':'offline:'+item.id}});synced+=1}catch(error){pending.push({...item,status:error?.response?'CONFLICT':'PENDING',error:error?.message})}}
  write(pending);return {synced,pending:pending.length};
}
