export interface InventoryCounter { total:number;sold:number;held:number;blocked:number;outOfOrder:number;stopSell:boolean }
export function availableRooms(v:InventoryCounter){return v.total-v.sold-v.held-v.blocked-v.outOfOrder;}
export function canHold(v:InventoryCounter,quantity:number){return quantity>0&&!v.stopSell&&availableRooms(v)>=quantity;}
export function roomDateQuantities(request:{rooms:Array<{roomTypeId:string;count:number}>},dates:string[]){const result=new Map<string,{roomTypeId:string;date:string;quantity:number}>();for(const room of request.rooms)for(const date of dates){const key=`${room.roomTypeId}:${date}`;const prior=result.get(key);result.set(key,{roomTypeId:room.roomTypeId,date,quantity:(prior?.quantity??0)+room.count});}return [...result.values()];}
