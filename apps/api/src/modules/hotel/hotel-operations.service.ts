import { createHash } from 'node:crypto';
import { HttpStatus,Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { AddFolioChargeDto,AddFolioPaymentDto,AssignHotelRoomsDto,CheckInHotelDto,CreateHousekeepingTaskDto,UpdateHousekeepingTaskDto } from './dto/hotel-operations.dto';
import { calculateHotelFolioFinancials } from './hotel-folio-financials';
import { hotelRoomReadiness } from './hotel-room-readiness';
import { availableScheduledRooms, bookingInterval, hourlySchedulingInUse, lockHotelSchedule } from './hotel-hourly-stays';
import { hotelDateKey, hotelDayWindow, hotelLocalMidnight, shiftHotelDateKey } from './hotel-local-dates';
import { earnedPoints } from '../phase7/loyalty.rules';
import { VipPassService, type VipPassUnlockResult } from '../vip-pass/vip-pass.service';

@Injectable()
export class HotelOperationsService{
 constructor(
  private readonly tenants:TenantPrismaService,
  private readonly vipPass:VipPassService,
 ){}
 dashboard(businessId:string,propertyId:string){return this.tenants.forTenant(businessId,async tx=>{let property=await tx.hotelProperty.findFirst({where:{id:propertyId,businessId},select:{id:true,businessId:true,name:true,city:true,state:true,timeZone:true}});if(!property)this.notFound('Property');const effectiveBizId=property.businessId||businessId;const now=new Date();const timeZone=property.timeZone||'UTC';const {today:todayStr,startOfToday,startOfWeek,startOfTomorrow}=hotelDayWindow(now,timeZone);const hotelDateBoundaryToday=new Date(todayStr+'T00:00:00.000Z');const hotelDateBoundaryTomorrow=new Date(shiftHotelDateKey(todayStr,1)+'T00:00:00.000Z');const [arrivals,inHouse,departures,rooms,tasks,todayBookingsList,foliList,weekPayments,recentBookingsList,histories,maintenanceTickets,allTodayArrivalsBookings,allTodayDeparturesBookings]=await Promise.all([tx.hotelBooking.findMany({where:{businessId,propertyId,status:'CONFIRMED'},include:{rooms:{include:{assignment:{include:{room:true}}}}},orderBy:{checkIn:'asc'}}),tx.hotelBooking.findMany({where:{businessId,propertyId,status:'CHECKED_IN'},include:{rooms:{include:{assignment:{include:{room:true}}}},folio:true},orderBy:{checkOut:'asc'}}),tx.hotelBooking.findMany({where:{businessId,propertyId,status:'CHECKED_IN',checkOut:{lt:hotelDateBoundaryTomorrow}},include:{rooms:{include:{assignment:{include:{room:true}}}},folio:true},orderBy:{checkOut:'asc'}}),tx.hotelRoom.findMany({where:{propertyId},include:{roomType:{select:{name:true}},assignments:{where:{OR:[{status:'ACTIVE'},{hourly:true,status:'RELEASED',releasedAt:{gt:new Date(now.getTime()-86400000)},booking:{status:'CHECKED_OUT'}}]},include:{booking:{select:{status:true,stayMode:true,scheduledCheckIn:true,scheduledCheckOut:true,hourlyBufferMinutes:true,hourlyPackHours:true}}}}},orderBy:{number:'asc'}}),tx.hotelHousekeepingTask.findMany({where:{businessId,propertyId,status:{in:['TODO','IN_PROGRESS']}},include:{room:true},orderBy:[{priority:'desc'},{createdAt:'asc'}]}),tx.hotelBooking.findMany({where:{businessId,propertyId,createdAt:{gte:startOfToday,lt:startOfTomorrow}},include:{rooms:{include:{assignment:{include:{room:true}}}}},orderBy:{createdAt:'desc'}}),tx.hotelFolio.findMany({where:{businessId,propertyId,status:{in:['OPEN','SETTLED']}}}),tx.hotelFolioPayment.findMany({where:{businessId,folio:{propertyId},createdAt:{gte:startOfWeek}},select:{amount:true,method:true,createdAt:true}}),tx.hotelBooking.findMany({where:{businessId,propertyId},include:{rooms:{include:{assignment:{include:{room:{include:{roomType:true}}}}}}},orderBy:{createdAt:'desc'},take:10}),tx.hotelBookingHistory.findMany({where:{businessId,booking:{propertyId}},include:{booking:{select:{bookingNumber:true,guestName:true,rooms:{include:{assignment:{include:{room:true}}}}}}},orderBy:{createdAt:'desc'},take:25}),tx.hotelRoomMaintenanceTicket.findMany({where:{propertyId,status:{in:['OPEN','IN_PROGRESS']}},orderBy:{createdAt:'desc'}}),tx.hotelBooking.findMany({where:{businessId,propertyId,checkIn:{gte:hotelDateBoundaryToday,lt:hotelDateBoundaryTomorrow},status:{in:['CONFIRMED','CHECKED_IN']}},select:{id:true,bookingNumber:true,guestName:true,status:true,checkIn:true}}),tx.hotelBooking.findMany({where:{businessId,propertyId,checkOut:{gte:hotelDateBoundaryToday,lt:hotelDateBoundaryTomorrow},status:{in:['CHECKED_IN','CHECKED_OUT']}},select:{id:true,bookingNumber:true,guestName:true,status:true,checkOut:true}})]);const totalRooms=rooms.length;const inHouseRoomIds=new Set(inHouse.flatMap(b=>(b.rooms||[]).map(r=>r.assignment?.roomId).filter(Boolean) as string[]));const occupiedRooms=inHouseRoomIds.size||inHouse.reduce((s,b)=>s+Math.max(1,b.rooms?.length||0),0);const maintenanceRooms=rooms.filter(r=>r.status==='OUT_OF_ORDER'||r.housekeepingStatus==='OUT_OF_SERVICE').length;const cleaningRooms=rooms.filter(r=>r.housekeepingStatus==='DIRTY'||tasks.some(t=>t.roomId===r.id)).length;const vacantRooms=rooms.filter(r=>r.status==='ACTIVE'&&['CLEAN','INSPECTED'].includes(r.housekeepingStatus)&&!inHouseRoomIds.has(r.id)).length;const occupancyPct=totalRooms>0?Number(((occupiedRooms/totalRooms)*100).toFixed(1)):0;const todayCheckInsCount=allTodayArrivalsBookings.length>0?allTodayArrivalsBookings.length:arrivals.filter(b=>b.checkIn.toISOString().slice(0,10)===todayStr).length;const todayCheckOutsCount=allTodayDeparturesBookings.length>0?allTodayDeparturesBookings.length:departures.length;const pendingCheckInsCount=arrivals.filter(b=>b.checkIn<hotelDateBoundaryTomorrow).length;const pendingCheckOutsCount=departures.length;const walkInGuestsCount=todayBookingsList.filter(b=>b.channel==='WALK_IN').length;const bookingsWithBalance=[...inHouse,...arrivals].filter(b=>Number(b.balanceAmount||0)>0.01);const pendingFolioBalances=foliList.reduce((s,f)=>s+Math.max(0,Number(f.balance||0)),0);const pendingBookingsBalances=bookingsWithBalance.reduce((s,b)=>s+Number(b.balanceAmount||0),0);const pendingPaymentsSum=pendingFolioBalances>0?pendingFolioBalances:pendingBookingsBalances;const pendingPaymentsCount=bookingsWithBalance.length;const roomChangeTickets=maintenanceTickets.filter(t=>(t.issueDescription||'').toLowerCase().includes('change')||(t.issueDescription||'').toLowerCase().includes('swap')||(t.issueDescription||'').toLowerCase().includes('transfer'));const roomChangeBookings=inHouse.filter(b=>(b.specialRequests||'').toLowerCase().includes('room change')||(b.specialRequests||'').toLowerCase().includes('change room'));const roomChangeRequestsCount=roomChangeTickets.length+roomChangeBookings.length;const guestRequestsList=tasks.filter(t=>t.taskType!=='CHECKOUT_CLEAN');const inHouseRequests=inHouse.filter(b=>b.specialRequests&&b.specialRequests.trim().length>0);const guestRequestsCount=guestRequestsList.length+inHouseRequests.length;const notifications:Array<{id:string;type:string;severity:'high'|'medium'|'low';title:string;message:string;time:string;actionTab:string;actionLabel:string}>=[];if(pendingCheckOutsCount>0){notifications.push({id:'notif-departures',type:'CHECKOUT_DUE',severity:'high',title:'Pending Check-Outs Due Today',message:`${pendingCheckOutsCount} guest(s) are scheduled to depart today and await key return & bill settlement.`,time:'Today',actionTab:'check-out',actionLabel:'Settle Folios'});}if(pendingCheckInsCount>0){notifications.push({id:'notif-arrivals',type:'ARRIVAL_PENDING',severity:'medium',title:'Pending Arrivals Scheduled',message:`${pendingCheckInsCount} reservation(s) arriving today have not yet completed front desk check-in.`,time:'Today',actionTab:'check-in',actionLabel:'Process Check-in'});}const unassignedArrivals=arrivals.filter(b=>!b.rooms?.some(r=>r.assignment?.roomId));if(unassignedArrivals.length>0){notifications.push({id:'notif-unassigned',type:'ASSIGNMENT_NEEDED',severity:'high',title:'Unassigned Room Allocations',message:`${unassignedArrivals.length} arriving booking(s) require physical room assignments.`,time:'Action Required',actionTab:'allocation',actionLabel:'Assign Rooms'});}if(cleaningRooms>0){notifications.push({id:'notif-cleaning',type:'HOUSEKEEPING',severity:'medium',title:'Rooms Awaiting Turnover',message:`${cleaningRooms} room(s) require housekeeping attention or cleaning before next check-in.`,time:'Housekeeping',actionTab:'allocation',actionLabel:'View Rooms'});}if(pendingPaymentsCount>0){notifications.push({id:'notif-payments',type:'PAYMENT',severity:'medium',title:'Outstanding Guest Balances',message:`₹${Math.round(pendingPaymentsSum).toLocaleString('en-IN')} pending collection across ${pendingPaymentsCount} active guest booking(s).`,time:'Billing',actionTab:'check-out',actionLabel:'Review Balances'});}if(roomChangeRequestsCount>0){notifications.push({id:'notif-room-changes',type:'ROOM_CHANGE',severity:'medium',title:'Active Room Change Requests',message:`${roomChangeRequestsCount} guest room transfer request(s) are currently logged.`,time:'Front Desk',actionTab:'allocation',actionLabel:'Review Requests'});}const todayPayments=weekPayments.filter(p=>p.createdAt>=startOfToday&&p.createdAt<startOfTomorrow);const todayPaymentsSum=todayPayments.reduce((s,p)=>s+Number(p.amount||0),0);const todayRevenue=todayPaymentsSum;const [hourlyBookings,hourlyCharges]=await Promise.all([tx.hotelBooking.count({where:{businessId,propertyId,stayMode:'HOURLY',checkIn:hotelDateBoundaryToday,status:{in:['CONFIRMED','CHECKED_IN','CHECKED_OUT']}}}),tx.hotelFolioCharge.aggregate({where:{businessId,createdAt:{gte:startOfToday,lt:startOfTomorrow},voidedAt:null,type:'ACCOMMODATION',folio:{propertyId,booking:{stayMode:'HOURLY'}}},_sum:{total:true}})]);const hourlyRoomRevenue=Number(hourlyCharges._sum.total??0);const overnightInHouse=inHouse.filter(booking=>booking.stayMode!=='HOURLY');const overnightOccupiedRooms=overnightInHouse.reduce((sum,booking)=>sum+booking.rooms.length,0);const dailyRoomRevenue=overnightInHouse.reduce((sum,booking)=>{const roomsInBooking=booking.rooms||[];const nights=roomsInBooking.flatMap(room=>Array.isArray(room.nightlyBreakdown)?room.nightlyBreakdown:[]) as Array<{date?:string;taxableValue?:unknown;total?:unknown;tax?:unknown}>;const dated=nights.filter(night=>night.date===todayStr);if(dated.length)return sum+dated.reduce((value,night)=>value+Number(night.taxableValue??(Number(night.total||0)-Number(night.tax||0))),0);const stayNights=Math.max(1,Math.round((booking.checkOut.getTime()-booking.checkIn.getTime())/86400000));return sum+Number(booking.roomTotal||0)/stayNights;},0);const dayNames=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];let maxRevenue=0;const revenueDays=dayNames.map((day,idx)=>{const dayKey=shiftHotelDateKey(hotelDateKey(startOfWeek,timeZone),idx);const dayStart=hotelLocalMidnight(dayKey,timeZone);const dayEnd=new Date(hotelLocalMidnight(shiftHotelDateKey(dayKey,1),timeZone).getTime()-1);const dayPayments=weekPayments.filter(p=>p.createdAt>=dayStart&&p.createdAt<=dayEnd);const rev=dayPayments.reduce((s,p)=>s+Number(p.amount||0),0);if(rev>maxRevenue)maxRevenue=rev;return {day,revenue:rev,label:`₹${rev.toLocaleString('en-IN')}`,heightPct:0,isPeak:false};});revenueDays.forEach(item=>{item.heightPct=maxRevenue>0?Math.max(6,Math.round((item.revenue/maxRevenue)*90)):6;item.isPeak=maxRevenue>0&&item.revenue===maxRevenue;});const activities:Array<{id:string;title:string;desc:string;time:string;createdAt:Date;type:string}>=[];histories.forEach(h=>{const action=h.toStatus==='CHECKED_IN'?'Guest checked in':h.toStatus==='CHECKED_OUT'?'Guest checked out':`Booking ${h.toStatus.toLowerCase()}`;activities.push({id:`hist-${h.id}`,title:action,desc:`Booking #${h.booking?.bookingNumber||''} · ${h.booking?.guestName||'Guest'} ${h.reason?`(${h.reason})`:''}`,time:new Date(h.createdAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),createdAt:h.createdAt,type:h.toStatus==='CHECKED_IN'?'checkin':'booking'});});todayBookingsList.forEach(b=>{activities.push({id:`book-${b.id}`,title:'New booking received',desc:`Booking #${b.bookingNumber} · ${b.guestName}`,time:new Date(b.createdAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),createdAt:b.createdAt,type:'booking'});});todayPayments.forEach(p=>{activities.push({id:`pay-${p.createdAt.getTime()}`,title:'Payment received',desc:`₹${Number(p.amount).toLocaleString('en-IN')} · ${p.method}`,time:new Date(p.createdAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),createdAt:p.createdAt,type:'payment'});});activities.sort((a,b)=>b.createdAt.getTime()-a.createdAt.getTime());const recentActivities=activities.slice(0,5).map(({id,title,desc,time,type})=>({id,title,desc,time,type}));const stats={totalRooms,occupiedRooms,availableRooms:vacantRooms,vacantRooms,cleaningRooms,maintenanceRooms,todayCheckIns:todayCheckInsCount,todayCheckOuts:todayCheckOutsCount,inHouseGuests:inHouse.length,todayBookings:todayBookingsList.length,pendingCheckIns:pendingCheckInsCount,pendingCheckOuts:pendingCheckOutsCount,walkInGuests:walkInGuestsCount,pendingPayments:pendingPaymentsCount,pendingPaymentsAmount:pendingPaymentsSum,roomChangeRequests:roomChangeRequestsCount,guestRequests:guestRequestsCount,receptionNotificationsCount:notifications.length,todayRevenue,hourlyBookings,hourlyRoomRevenue,occupancyPct,revPar:totalRooms>0?Math.round(dailyRoomRevenue/totalRooms):0,adr:overnightOccupiedRooms>0?Math.round(dailyRoomRevenue/overnightOccupiedRooms):0,vipGuestsCount:0,activeBookingsCount:arrivals.length+inHouse.length};return {property,arrivals,inHouse,departures,rooms,tasks,maintenanceTickets,roomChangeTickets,stats,notifications,revenueDays,recentActivities,recentBookings:recentBookingsList,bookingHistories:histories};});}
 assignRooms(businessId:string,actorId:string,key:string,bookingId:string,dto:AssignHotelRoomsDto){return this.mutate(businessId,actorId,key,'hotel.rooms.assigned',{bookingId,dto},async tx=>{const target=await tx.hotelBooking.findFirst({where:{id:bookingId,businessId},select:{propertyId:true}});if(!target)this.invalid('Booking not found');await lockHotelSchedule(tx,target.propertyId);await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_bookings WHERE id=${bookingId}::uuid AND business_id=${businessId}::uuid FOR UPDATE`);const booking=await tx.hotelBooking.findFirst({where:{id:bookingId,businessId,status:{in:['CONFIRMED','CHECKED_IN']}},include:{rooms:true}});if(!booking)this.invalid('Only confirmed or checked-in bookings can receive rooms');if(dto.assignments.length!==booking.rooms.length||new Set(dto.assignments.map(a=>a.bookingRoomId)).size!==booking.rooms.length)this.invalid('Every booked room must have exactly one physical room assignment');if(new Set(dto.assignments.map(a=>a.roomId)).size!==dto.assignments.length)this.invalid('Each booked room must use a different physical room');await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_rooms WHERE id IN (${Prisma.join(dto.assignments.map(a=>Prisma.sql`${a.roomId}::uuid`))}) ORDER BY id FOR UPDATE`);for(const input of dto.assignments){const booked=booking.rooms.find(r=>r.id===input.bookingRoomId);if(!booked)this.invalid('Booking room does not belong to this booking');const room=await tx.hotelRoom.findFirst({where:{id:input.roomId,propertyId:booking.propertyId,status:'ACTIVE'}});if(!room)this.invalid('Assigned room not found or not active');if(room.roomTypeId!==booked.roomTypeId)this.invalid('Assigned room does not match the booked room category');const ownAssignment=await tx.hotelRoomAssignment.findFirst({where:{bookingRoomId:booked.id,roomId:room.id,status:'ACTIVE'}});if(!ownAssignment&&hotelRoomReadiness(room)!=='READY')this.invalid('Room must be clean, inspected where applicable, and ready before allocation');const clock=await tx.hotelProperty.findUniqueOrThrow({where:{id:booking.propertyId}});
const overlap=await hourlySchedulingInUse(tx,booking.propertyId)
  ? !(await availableScheduledRooms(tx,{propertyId:booking.propertyId,roomTypeId:room.roomTypeId,roomId:room.id,clock,interval:bookingInterval(booking,clock),ignoreBookingId:bookingId,includeUnassigned:false})).rooms.length
  : await tx.hotelRoomAssignment.findFirst({where:{roomId:room.id,status:'ACTIVE',bookingId:{not:bookingId},checkIn:{lt:booking.checkOut},checkOut:{gt:booking.checkIn}}});if(overlap)throw new DomainException(ErrorCode.VALIDATION_FAILED,`Room ${room.number} is already assigned for these dates`,HttpStatus.CONFLICT);const existingAssignment=await tx.hotelRoomAssignment.findFirst({where:{bookingRoomId:booked.id,status:'ACTIVE'}});if(existingAssignment&&existingAssignment.roomId!==room.id){await tx.hotelRoomAssignment.update({where:{id:existingAssignment.id},data:{status:'RELEASED',releasedAt:new Date()}});await tx.hotelRoom.update({where:{id:existingAssignment.roomId},data:{housekeepingStatus:'DIRTY'}});await tx.hotelBookingHistory.create({data:{id:uuidv7(),businessId,bookingId,actorId,fromStatus:booking.status,toStatus:booking.status,reason:[`Room changed to Room ${room.number}`,dto.reason?.trim()].filter(Boolean).join('; ')}});}else if(!existingAssignment){await tx.hotelBookingHistory.create({data:{id:uuidv7(),businessId,bookingId,actorId,fromStatus:booking.status,toStatus:booking.status,reason:[`Room allocated: Room ${room.number}`,dto.reason?.trim()].filter(Boolean).join('; ')}});}await tx.hotelRoomAssignment.upsert({where:{bookingRoomId:booked.id},create:{id:uuidv7(),businessId,propertyId:booking.propertyId,bookingId,bookingRoomId:booked.id,roomId:room.id,checkIn:booking.checkIn,checkOut:booking.checkOut,hourly:booking.stayMode==='HOURLY',assignedBy:actorId},update:{roomId:room.id,checkIn:booking.checkIn,checkOut:booking.checkOut,hourly:booking.stayMode==='HOURLY',status:'ACTIVE',assignedBy:actorId,assignedAt:new Date(),releasedAt:null}});}return tx.hotelBooking.findUnique({where:{id:bookingId},include:{rooms:{include:{assignment:{include:{room:true}}}}}});});}
checkIn(businessId:string,actorId:string,key:string,bookingId:string,dto:CheckInHotelDto){return this.mutate(businessId,actorId,key,'hotel.stay.checked_in',{bookingId,dto},async tx=>{const target=await tx.hotelBooking.findFirst({where:{id:bookingId,businessId},select:{propertyId:true}});if(!target)this.invalid('Booking not found');await lockHotelSchedule(tx,target.propertyId);await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_bookings WHERE id=${bookingId}::uuid AND business_id=${businessId}::uuid FOR UPDATE`);const booking=await tx.hotelBooking.findFirst({where:{id:bookingId,businessId,status:'CONFIRMED'},include:{rooms:{include:{assignment:{include:{room:true}}}},payments:{where:{status:'CAPTURED'},take:1}}});if(!booking)this.invalid('Only confirmed bookings can check in');if(booking.stayMode==='HOURLY'&&booking.scheduledCheckIn&&booking.scheduledCheckOut&&(booking.scheduledCheckIn>new Date()||booking.scheduledCheckOut<=new Date()))this.invalid('Check in during the scheduled hourly stay.');if(!dto.identityVerified)this.invalid('Guest identity must be verified');if(!booking.rooms.length||booking.rooms.some(r=>!r.assignment||r.assignment.status!=='ACTIVE'))this.invalid('Assign every physical room before check-in');const assignedRoomIds=booking.rooms.map(r=>r.assignment!.roomId);await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_rooms WHERE id IN (${Prisma.join(assignedRoomIds.map(roomId=>Prisma.sql`${roomId}::uuid`))}) ORDER BY id FOR UPDATE`);const currentRooms=await tx.hotelRoom.findMany({where:{id:{in:assignedRoomIds},propertyId:booking.propertyId}});if(currentRooms.length!==assignedRoomIds.length||currentRooms.some(room=>hotelRoomReadiness(room)!=='READY'))this.invalid('Every assigned room must be operationally ready before check-in');if(await hourlySchedulingInUse(tx,booking.propertyId)){
  const clock=await tx.hotelProperty.findUniqueOrThrow({where:{id:booking.propertyId}});
  for(const room of currentRooms){
    const available=await availableScheduledRooms(tx,{propertyId:booking.propertyId,roomTypeId:room.roomTypeId,roomId:room.id,clock,interval:bookingInterval(booking,clock),ignoreBookingId:bookingId,includeUnassigned:false,requireReady:true});
    if(!available.rooms.length)this.invalid('An assigned room is still reserved or occupied.');
  }
}const stay=await tx.hotelStay.create({data:{id:uuidv7(),businessId,propertyId:booking.propertyId,bookingId,checkedInBy:actorId,identityVerified:true,...(dto.guestNotes?{guestNotes:dto.guestNotes}:{})}});const existingFolio=await tx.hotelFolio.findFirst({where:{businessId,bookingId}});if(existingFolio){await this.recalculateFolio(tx,businessId,bookingId,existingFolio.id);}else{const folioId=uuidv7();await tx.hotelFolio.create({data:{id:folioId,businessId,propertyId:booking.propertyId,bookingId,folioNumber:`FOL-${booking.bookingNumber.slice(-10)}`,chargeTotal:booking.grandTotal,paymentTotal:booking.paidAmount,balance:booking.grandTotal.minus(booking.paidAmount)}});await tx.hotelFolioCharge.create({data:{id:uuidv7(),businessId,folioId,type:'ACCOMMODATION',description:booking.hourlyPackHours ? `Hourly room stay (${booking.hourlyPackHours}h) ${booking.bookingNumber}` : `Accommodation ${booking.bookingNumber}`,quantity:1,unitPrice:booking.grandTotal.minus(booking.taxTotal),taxableValue:booking.grandTotal.minus(booking.taxTotal),taxAmount:booking.taxTotal,total:booking.grandTotal,sourceType:'BOOKING',sourceId:booking.id,postedBy:actorId}});if(booking.paidAmount.gt(0)){const captured=booking.payments?.[0];await tx.hotelFolioPayment.create({data:{id:uuidv7(),businessId,folioId,method:captured?'UPI':'CASH',amount:booking.paidAmount,reference:captured?.providerPaymentId?`Gateway advance (${captured.providerPaymentId})`:'Advance payment on record',receivedBy:actorId}});}await this.recalculateFolio(tx,businessId,bookingId,folioId);}await tx.hotelBooking.update({where:{id:bookingId},data:{status:'CHECKED_IN',version:{increment:1}}});await tx.hotelBookingHistory.create({data:{id:uuidv7(),businessId,bookingId,actorId,fromStatus:'CONFIRMED',toStatus:'CHECKED_IN',reason:'Front desk check-in'}});return {stay,folio:await this.folioTx(tx,businessId,bookingId)};});}
 folio(businessId:string,bookingId:string){return this.tenants.forTenant(businessId,tx=>this.folioTx(tx,businessId,bookingId));}
 addCharge(businessId:string,actorId:string,key:string,bookingId:string,dto:AddFolioChargeDto){return this.mutate(businessId,actorId,key,'hotel.folio.charge_added',{bookingId,dto},async tx=>{const folio=await this.openFolio(tx,businessId,bookingId);const booking=await tx.hotelBooking.findUniqueOrThrow({where:{id:bookingId},select:{status:true}});if(booking.status!=='CHECKED_IN')this.invalid('Additional charges can only be posted for checked-in in-house guests');await this.recalculateFolio(tx,businessId,bookingId,folio.id);const quantity=new Prisma.Decimal(dto.quantity),unit=new Prisma.Decimal(dto.unitPrice),taxable=quantity.mul(unit).toDecimalPlaces(2),tax=new Prisma.Decimal(dto.taxAmount??0),total=taxable.add(tax);if(total.lte(0))this.invalid('Charge amount must be greater than zero');await tx.hotelFolioCharge.create({data:{id:uuidv7(),businessId,folioId:folio.id,type:dto.type,description:dto.description,quantity,unitPrice:unit,taxableValue:taxable,taxAmount:tax,total,postedBy:actorId}});await this.recalculateFolio(tx,businessId,bookingId,folio.id);return this.folioTx(tx,businessId,bookingId);});}
 addPayment(businessId:string,actorId:string,key:string,bookingId:string,dto:AddFolioPaymentDto){return this.mutate(businessId,actorId,key,'hotel.folio.payment_added',{bookingId,dto},async tx=>{const folio=await this.openFolio(tx,businessId,bookingId);const booking=await tx.hotelBooking.findUniqueOrThrow({where:{id:bookingId},select:{status:true}});if(['CANCELLED','NO_SHOW','EXPIRED','CLOSED'].includes(booking.status))this.invalid('Cannot collect payment for a cancelled or closed reservation');await this.recalculateFolio(tx,businessId,bookingId,folio.id);const current=await tx.hotelFolio.findUniqueOrThrow({where:{id:folio.id}}),amount=new Prisma.Decimal(dto.amount);if(amount.gt(current.balance))this.invalid('Payment cannot exceed the folio balance');await tx.hotelFolioPayment.create({data:{id:uuidv7(),businessId,folioId:folio.id,method:dto.method,amount,receivedBy:actorId,...(dto.reference?{reference:dto.reference}:{})}});await this.recalculateFolio(tx,businessId,bookingId,folio.id);return this.folioTx(tx,businessId,bookingId);});}
 checkOut(businessId:string,actorId:string,key:string,bookingId:string){return this.mutate(businessId,actorId,key,'hotel.stay.checked_out',{bookingId},async tx=>{const target=await tx.hotelBooking.findFirst({where:{id:bookingId,businessId},select:{propertyId:true}});if(!target)this.invalid('Booking not found');await lockHotelSchedule(tx,target.propertyId);await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_bookings WHERE id=${bookingId}::uuid AND business_id=${businessId}::uuid FOR UPDATE`);const booking=await tx.hotelBooking.findFirst({where:{id:bookingId,businessId,status:'CHECKED_IN'},include:{folio:true,roomAssignments:{where:{status:'ACTIVE'},include:{room:true}},stay:true}});if(!booking?.folio||!booking.stay)this.invalid('Active checked-in stay not found');const totals=await this.recalculateFolio(tx,businessId,bookingId,booking.folio.id);if(totals.balance>0.009)throw new DomainException(ErrorCode.PAYMENT_REQUIRED,'Settle the folio before checkout',HttpStatus.CONFLICT,{balance:totals.balance.toFixed(2)});for(const assignment of booking.roomAssignments){await tx.hotelRoomAssignment.update({where:{id:assignment.id},data:{status:'RELEASED',releasedAt:new Date()}});await tx.hotelRoom.update({where:{id:assignment.roomId},data:{housekeepingStatus:'DIRTY'}});const pendingTask=await tx.hotelHousekeepingTask.findFirst({where:{businessId,roomId:assignment.roomId,status:{in:['TODO','IN_PROGRESS']}}});if(!pendingTask)await tx.hotelHousekeepingTask.create({data:{id:uuidv7(),businessId,propertyId:booking.propertyId,roomId:assignment.roomId,bookingId,priority:'HIGH',taskType:'CHECKOUT_CLEAN'}});}await tx.hotelStay.update({where:{bookingId},data:{checkedOutBy:actorId,checkedOutAt:new Date()}});await tx.hotelFolio.update({where:{id:booking.folio.id},data:{status:'CLOSED',closedAt:new Date()}});await tx.hotelBooking.update({where:{id:bookingId},data:{status:'CHECKED_OUT',version:{increment:1}}});await tx.hotelBookingHistory.create({data:{id:uuidv7(),businessId,bookingId,actorId,fromStatus:'CHECKED_IN',toStatus:'CHECKED_OUT',reason:'Front desk checkout'}});
  let loyaltyAwarded: { points: number; balanceAfter: number; programName: string; loyaltyType: string } | null = null;
  let vipPassUnlocked: VipPassUnlockResult | null = null;
  let resolvedCustomerId = booking.customerUserId || null;
  if (!resolvedCustomerId && (booking.guestEmail || booking.guestPhone)) {
    const phoneDigits = String(booking.guestPhone || '').replace(/\D/g, '');
    const candidates = [
      booking.guestPhone?.trim(),
      phoneDigits ? `+91${phoneDigits.slice(-10)}` : '',
      phoneDigits.slice(-10),
    ].filter((v): v is string => Boolean(v));
    const matchedUser = await tx.user.findFirst({
      where: {
        deletedAt: null,
        OR: [
          ...(booking.guestEmail ? [{ email: booking.guestEmail.trim().toLowerCase() }] : []),
          ...(candidates.length ? [{ phone: { in: candidates } }] : []),
        ],
      },
      select: { id: true },
    });
    resolvedCustomerId = matchedUser?.id ?? null;
  }
  const program = await tx.loyaltyProgram.findFirst({ where: { businessId, isActive: true } });
  if (program && resolvedCustomerId) {
    const customerId = resolvedCustomerId;
      const cfg = (program.config && typeof program.config === 'object' ? program.config : {}) as Record<string, unknown>;
      const loyaltyType = String(cfg.loyaltyType || 'POINTS').toUpperCase();
      const settledAmount = Math.max(0, Number(totals.paymentTotal || booking.grandTotal || 0));
      const pts = loyaltyType === 'STAMPS' ? 1 : earnedPoints(settledAmount, program.earnPointsPerRupee);
      const earnKey = `hotel-checkout:${bookingId}`;
      const existingEarn = await tx.loyaltyTransaction.findUnique({ where: { businessId_idempotencyKey: { businessId, idempotencyKey: earnKey } } });
      if (!existingEarn && pts > 0) {
        let wallet = await tx.loyaltyWallet.upsert({
          where: { businessId_customerId: { businessId, customerId } },
          create: { id: uuidv7(), businessId, customerId },
          update: {},
        });
        const nextBalance = wallet.pointsBalance + pts;
        wallet = await tx.loyaltyWallet.update({
          where: { id: wallet.id },
          data: { pointsBalance: nextBalance, lifetimeEarned: { increment: pts }, version: { increment: 1 } },
        });
        const expiresAt = program.pointsValidityDays ? new Date(Date.now() + program.pointsValidityDays * 86400000) : null;
        await tx.loyaltyTransaction.create({
          data: {
            id: uuidv7(),
            businessId,
            walletId: wallet.id,
            type: 'EARN',
            points: pts,
            balanceAfter: nextBalance,
            monetaryValue: new Prisma.Decimal(settledAmount),
            sourceType: 'HOTEL_BOOKING',
            sourceId: bookingId,
            idempotencyKey: earnKey,
            expiresAt,
          },
        });
        await tx.outboxEvent.create({
          data: {
            id: uuidv7(),
            businessId,
            eventType: 'loyalty.earned',
            aggregateId: wallet.id,
            payload: { customerId, points: pts, sourceType: 'HOTEL_BOOKING', bookingId },
          },
        });
        loyaltyAwarded = { points: pts, balanceAfter: nextBalance, programName: program.name, loyaltyType };
      }
  }
  if (resolvedCustomerId) {
    vipPassUnlocked = await this.vipPass.evaluateSpendQualificationTx(tx, {
      businessId,
      customerId: resolvedCustomerId,
      guestName: booking.guestName,
      guestPhone: booking.guestPhone,
      guestEmail: booking.guestEmail,
    });
  }
  return {checkedOut:true,housekeepingTasks:booking.roomAssignments.length,loyaltyAwarded,vipPassUnlocked};});}
  listFolios(businessId: string, propertyId: string) {
    return this.tenants.forTenant(businessId, async (tx) => {
      const folioInclude = {
        booking: {
          select: {
            id: true,
            bookingNumber: true,
            guestName: true,
            guestPhone: true,
            status: true,
            paymentMode: true,
            checkIn: true,
            checkOut: true,
            grandTotal: true,
            paidAmount: true,
            balanceAmount: true,
            channel: true,
            stay: { select: { checkedInAt: true, checkedOutAt: true } },
            rooms: {
              include: {
                assignment: {
                  include: {
                    room: {
                      select: {
                        number: true,
                        floor: true,
                        roomType: { select: { name: true } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        charges: { orderBy: { createdAt: 'desc' as const } },
        payments: { orderBy: { createdAt: 'desc' as const } },
      };

      const folios = await tx.hotelFolio.findMany({
        where: { businessId, propertyId },
        include: folioInclude,
        orderBy: { createdAt: 'desc' as const },
      });
      return folios.map((folio) => {
        const financials = calculateHotelFolioFinancials({
          charges: folio.charges.map((charge) => ({ total: charge.total.toString(), voidedAt: charge.voidedAt })),
          payments: folio.payments.map((payment) => ({ amount: payment.amount.toString() })),
          lifecycleStatus: folio.status
        });
        return { ...folio, ...financials, booking: { ...folio.booking, grandTotal: new Prisma.Decimal(financials.chargeTotal), paidAmount: new Prisma.Decimal(financials.paymentTotal), balanceAmount: new Prisma.Decimal(financials.balance) } };
      });
    });
  }
 tasks(businessId:string,propertyId:string){return this.tenants.forTenant(businessId,async tx=>{return tx.hotelHousekeepingTask.findMany({where:{businessId,propertyId},include:{room:{include:{roomType:true}}},orderBy:[{status:'asc'},{priority:'desc'},{createdAt:'asc'}]});});}
 createTask(businessId: string, actorId: string, dto: CreateHousekeepingTaskDto) {
  return this.tenants.forTenant(businessId, async tx => {
   const property = await tx.hotelProperty.findFirst({ where: { id: dto.propertyId, businessId }, select: { id: true } });
   if (!property) this.notFound('Property');
   await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_rooms WHERE id=${dto.roomId}::uuid AND property_id=${dto.propertyId}::uuid FOR UPDATE`);
   const room = await tx.hotelRoom.findFirst({ where: { id: dto.roomId, propertyId: dto.propertyId } });
   if (!room) this.notFound('Room');
   if (room.status !== 'ACTIVE' || room.housekeepingStatus === 'OUT_OF_SERVICE') this.invalid('Cleaning task cannot be created for an inactive or out-of-service room');
   if (!dto.taskType?.trim()) this.invalid('Task type is required');
   const assignedTo = dto.assignedTo || actorId;
   if (dto.assignedTo && !await tx.membership.findFirst({ where: { businessId, userId: dto.assignedTo, isActive: true, deletedAt: null }, select: { id: true } })) this.invalid('Assigned staff member is not active in this business');
   const activeTask = await tx.hotelHousekeepingTask.findFirst({ where: { businessId, roomId: room.id, status: { in: ['TODO', 'IN_PROGRESS'] } }, select: { id: true } });
   if (activeTask) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'An active cleaning task already exists for this room.', HttpStatus.CONFLICT);
   const task = await tx.hotelHousekeepingTask.create({ data: { id: uuidv7(), businessId, propertyId: dto.propertyId, roomId: room.id, bookingId: dto.bookingId || null, priority: dto.priority || 'NORMAL', taskType: dto.taskType!.trim(), notes: dto.notes?.trim() || null, assignedTo, status: 'TODO' }, include: { room: { include: { roomType: true } } } });
   if (room.status === 'ACTIVE') await tx.hotelRoom.update({ where: { id: room.id }, data: { housekeepingStatus: 'DIRTY' } });
   return task;
  });
 }
 updateTask(businessId: string, actorId: string, key: string, id: string, dto: UpdateHousekeepingTaskDto) {
  return this.mutate(businessId, actorId, key, 'hotel.housekeeping.updated', { id, dto }, async tx => {
   const locked = await tx.$queryRaw<Array<{ id: string; roomId: string }>>(Prisma.sql`SELECT id, room_id AS "roomId" FROM hotel_housekeeping_tasks WHERE id=${id}::uuid AND business_id=${businessId}::uuid FOR UPDATE`);
   if (!locked.length) this.notFound('Housekeeping task');
   await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_rooms WHERE id=${locked[0]!.roomId}::uuid FOR UPDATE`);
   const task = await tx.hotelHousekeepingTask.findFirst({ where: { id, businessId } });
   if (!task) this.notFound('Housekeeping task');
   const allowed: Record<string, string[]> = { TODO: ['IN_PROGRESS', 'DONE', 'CANCELLED'], IN_PROGRESS: ['DONE', 'TODO', 'CANCELLED'], DONE: ['TODO', 'IN_PROGRESS'] };
   if (!allowed[task.status]?.includes(dto.status)) this.invalid(`Cannot change ${task.status} to ${dto.status}`);
   const updated = await tx.hotelHousekeepingTask.update({ where: { id }, data: { status: dto.status, assignedTo: ['IN_PROGRESS', 'DONE'].includes(dto.status) ? (task.assignedTo || actorId) : task.assignedTo, ...(dto.priority ? { priority: dto.priority } : {}), ...(dto.notes !== undefined ? { notes: dto.notes.trim() || null } : {}), ...(dto.status === 'IN_PROGRESS' ? { startedAt: new Date() } : {}), ...(dto.status === 'DONE' ? { completedAt: new Date() } : {}) } });
   if (dto.status !== 'CANCELLED') {
    const room = await tx.hotelRoom.findUniqueOrThrow({ where: { id: task.roomId } });
    const remaining = await tx.hotelHousekeepingTask.count({ where: { businessId, roomId: task.roomId, id: { not: task.id }, status: { in: ['TODO', 'IN_PROGRESS'] } } });
    if (dto.status === 'DONE' && remaining === 0 && room.status === 'ACTIVE' && room.housekeepingStatus !== 'OUT_OF_SERVICE') await tx.hotelRoom.update({ where: { id: room.id }, data: { housekeepingStatus: 'CLEAN' } });
    if (dto.status !== 'DONE' && room.status === 'ACTIVE' && room.housekeepingStatus !== 'OUT_OF_SERVICE') await tx.hotelRoom.update({ where: { id: room.id }, data: { housekeepingStatus: 'DIRTY' } });
   }
   return updated;
  });
 }
 private async folioTx(tx:Prisma.TransactionClient,businessId:string,bookingId:string){const folio=await tx.hotelFolio.findFirst({where:{businessId,bookingId},include:{charges:{orderBy:{createdAt:'asc'}},payments:{orderBy:{createdAt:'asc'}},booking:{select:{bookingNumber:true,guestName:true,status:true}},property:{select:{name:true,gstin:true}}}});if(!folio)return null;const financials=calculateHotelFolioFinancials({charges:folio.charges.map(charge=>({total:charge.total.toString(),voidedAt:charge.voidedAt})),payments:folio.payments.map(payment=>({amount:payment.amount.toString()})),lifecycleStatus:folio.status});return {...folio,...financials,booking:{...folio.booking,grandTotal:new Prisma.Decimal(financials.chargeTotal),paidAmount:new Prisma.Decimal(financials.paymentTotal),balanceAmount:new Prisma.Decimal(financials.balance)}}}
 private async recalculateFolio(tx:Prisma.TransactionClient,businessId:string,bookingId:string,folioId:string){const [charges,payments]=await Promise.all([tx.hotelFolioCharge.findMany({where:{businessId,folioId},select:{total:true,voidedAt:true}}),tx.hotelFolioPayment.findMany({where:{businessId,folioId},select:{amount:true}})]);const financials=calculateHotelFolioFinancials({charges:charges.map(charge=>({total:charge.total.toString(),voidedAt:charge.voidedAt})),payments:payments.map(payment=>({amount:payment.amount.toString()}))});const chargeTotal=new Prisma.Decimal(financials.chargeTotal),paymentTotal=new Prisma.Decimal(financials.paymentTotal),balance=new Prisma.Decimal(financials.balance);await tx.hotelFolio.update({where:{id:folioId},data:{chargeTotal,paymentTotal,balance,status:financials.status as 'OPEN'|'SETTLED'}});await tx.hotelBooking.update({where:{id:bookingId},data:{grandTotal:chargeTotal,paidAmount:paymentTotal,balanceAmount:balance,version:{increment:1}}});return financials;}
 private async openFolio(tx:Prisma.TransactionClient,businessId:string,bookingId:string){const bookings=await tx.$queryRaw<Array<{id:string}>>(Prisma.sql`SELECT id FROM hotel_bookings WHERE id=${bookingId}::uuid AND business_id=${businessId}::uuid FOR UPDATE`);if(!bookings.length)this.notFound('Booking');await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_folios WHERE booking_id=${bookingId}::uuid AND business_id=${businessId}::uuid FOR UPDATE`);const folio=await tx.hotelFolio.findFirst({where:{businessId,bookingId,status:{in:['OPEN','SETTLED']}}});if(!folio)this.invalid('Open folio not found');return folio;}
 private mutate<T>(businessId:string,actorId:string,key:string,eventType:string,payload:unknown,work:(tx:Prisma.TransactionClient)=>Promise<T>){if(!key)throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_REQUIRED,'Idempotency-Key is required',HttpStatus.BAD_REQUEST);const hash=createHash('sha256').update(JSON.stringify({eventType,payload})).digest('hex');return this.tenants.forTenant(businessId,async tx=>{const replay=await tx.idempotencyKey.findUnique({where:{businessId_key:{businessId,key}}});if(replay){if(replay.requestHash!==hash)throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_CONFLICT,'Idempotency-Key conflict',HttpStatus.CONFLICT);return replay.responseBody as T;}const result=await work(tx),json=JSON.parse(JSON.stringify(result)) as Prisma.InputJsonValue;await tx.outboxEvent.create({data:{id:uuidv7(),businessId,eventType,aggregateId:(result as {id?:string})?.id??businessId,payload:{actorId}}});await tx.idempotencyKey.create({data:{id:uuidv7(),businessId,key,requestHash:hash,statusCode:200,responseBody:json,expiresAt:new Date(Date.now()+86400000)}});return result;});}
 private invalid(message:string):never{throw new DomainException(ErrorCode.VALIDATION_FAILED,message,HttpStatus.CONFLICT)}private notFound(name:string):never{throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND,`${name} not found`,HttpStatus.NOT_FOUND)}
}
