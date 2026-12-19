import { roomPhotoCategories, standardRoomAmenities } from './room-setup-options';
import type { CopyHotelRoomDto, SaveHotelCategorySetupDto, SaveHotelRoomSetupDto } from './dto/room-setup.dto';
import { ensureRegisteredHotelProperty } from './registered-hotel-property';
import { createHash } from 'node:crypto';
import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { getAuditContext } from '../../common/audit/audit-context';
import { AuditService } from '../../common/audit/audit.service';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { CreatePolicyDto, CreatePropertyDto, CreateRatePlanDto, CreateRoomDto, CreateRoomTypeDto, SetAmenitiesDto, UpdatePropertyDto, UpdateRatePlanDto, UpdateRoomDto, UpdateRoomTypeDto } from './dto/hotel.dto';
import { canPublishProperty, validateOccupancy } from './hotel-rules';
import { hotelRoomReadiness } from './hotel-room-readiness';

const includeProperty = {
  amenities: { include: { amenity: true } },
  hourlyStayConfigs: true,
  policies: { orderBy: { version: 'desc' as const } },
  rooms: {
    include: {
      roomType: true,
      assignments: { where: { status: 'ACTIVE' as const } }
    },
    orderBy: { number: 'asc' as const }
  },
  roomTypes: {
    include: {
      amenities: { include: { amenity: true } },
      rooms: {
        include: {
          assignments: { where: { status: 'ACTIVE' as const } },
          mediaAssets: { orderBy: { sortOrder: 'asc' as const } }
        }
      },
      ratePlans: { include: { ratePlan: true } },
      media: true,
      mediaAssets: { where: { roomId: null }, orderBy: { sortOrder: 'asc' as const } }
    },
    orderBy: { sort: 'asc' as const }
  },
  ratePlans: { include: { roomTypes: true }, orderBy: { createdAt: 'asc' as const } },
  media: { orderBy: { sort: 'asc' as const } },
  mediaAssets: { orderBy: { sortOrder: 'asc' as const } }
};

@Injectable()
export class HotelService {
  constructor(
    private readonly db: TenantPrismaService,
    @Optional() private readonly audit?: AuditService,
  ) {}
  amenities(businessId: string) { return this.db.forTenant(businessId, (tx) => tx.hotelAmenity.findMany({ where: { isActive: true }, orderBy: [{ category: 'asc' }, { name: 'asc' }] })); }

  async list(businessId: string) {
    const existing = await this.db.forTenant(businessId, (tx) =>
      tx.hotelProperty.findMany({
        where: { businessId }, include: includeProperty, orderBy: { createdAt: 'asc' },
      }),
    );
    if (existing.length > 0) return existing;
    try {
      await this.db.forTenant(businessId, (tx) => ensureRegisteredHotelProperty(tx, businessId));
      return await this.db.forTenant(businessId, (tx) =>
        tx.hotelProperty.findMany({
          where: { businessId }, include: includeProperty, orderBy: { createdAt: 'asc' },
        }),
      );
    } catch {
      return existing;
    }
  }

  listRatePlans(businessId: string, propertyId: string) {
    return this.db.forTenant(businessId, async tx => {
      await this.property(tx, businessId, propertyId);
      return tx.hotelRatePlan.findMany({
        where: { propertyId },
        include: { roomTypes: true },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      });
    });
  }

  async get(businessId: string, id: string) {
    const value = await this.db.forTenant(businessId, (tx) =>
      tx.hotelProperty.findFirst({ where: { id, businessId }, include: includeProperty }));
    if (!value) this.notFound('Property');
    return value;
  }

  createProperty(businessId: string, actorId: string, key: string, dto: CreatePropertyDto) {
    return this.mutate(businessId, actorId, key, 'hotel.property.created', dto, async (tx) => {
      if (dto.branchId && !await tx.branch.findFirst({ where: { id: dto.branchId, businessId, deletedAt: null } })) this.notFound('Branch');
      await tx.businessIndustryPack.upsert({ where: { businessId_pack: { businessId, pack: 'HOTEL' } }, create: { id: uuidv7(), businessId, pack: 'HOTEL', settings: { paymentModel: 'PAY_AT_HOTEL', advancePercent: 20 } }, update: { enabled: true } });
      const property = await tx.hotelProperty.create({
        data: {
          id: uuidv7(),
          businessId,
          ...dto,
          slug: dto.slug.trim().toLowerCase(),
          status: 'LIVE',
          listedOnMarketplace: true,
        },
      });
      await tx.hotelPropertyPolicy.create({ data: { id: uuidv7(), propertyId: property.id, version: 1, name: 'Standard flexible policy', cancellation: { freeUntilHours: 24, latePenalty: 'FIRST_NIGHT' }, childPolicy: { freeAgeMax: 5 }, extraBedPolicy: { available: false }, paymentPolicy: { model: 'PAY_AT_HOTEL', advancePercent: 20 }, idRequirements: { localIdAllowed: dto.localIdAllowed ?? false } } });
      return tx.hotelProperty.findUniqueOrThrow({ where: { id: property.id }, include: includeProperty });
    });
  }
  updateProperty(businessId: string, actorId: string, key: string, id: string, dto: UpdatePropertyDto) { return this.mutate(businessId, actorId, key, 'hotel.property.updated', { id, ...dto }, async (tx) => { const current = await this.property(tx, businessId, id); if (dto.status === 'LIVE') { const [roomTypes, ratePlans, activePolicy] = await Promise.all([tx.hotelRoomType.count({ where: { propertyId: id, isActive: true } }), tx.hotelRatePlan.count({ where: { propertyId: id, isActive: true } }), tx.hotelPropertyPolicy.count({ where: { propertyId: id, isActive: true } })]); if (!canPublishProperty({ roomTypes, ratePlans, activePolicy: activePolicy > 0, address: Boolean(dto.addressLine1 ?? current.addressLine1) })) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Complete an active policy, room type and rate plan before going live', HttpStatus.CONFLICT); } return tx.hotelProperty.update({ where: { id }, data: dto, include: includeProperty }); }); }
  setAmenities(businessId: string, actorId: string, key: string, id: string, dto: SetAmenitiesDto) { return this.mutate(businessId, actorId, key, 'hotel.property.amenities_updated', { id, ...dto }, async (tx) => { await this.property(tx, businessId, id); const count = await tx.hotelAmenity.count({ where: { id: { in: dto.amenityIds }, isActive: true } }); if (count !== new Set(dto.amenityIds).size) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'One or more amenities are invalid', HttpStatus.BAD_REQUEST); await tx.hotelPropertyAmenity.deleteMany({ where: { propertyId: id } }); await tx.hotelPropertyAmenity.createMany({ data: [...new Set(dto.amenityIds)].map((amenityId) => ({ propertyId: id, amenityId })) }); return tx.hotelProperty.findUniqueOrThrow({ where: { id }, include: includeProperty }); }); }
  createPolicy(businessId: string, actorId: string, key: string, id: string, dto: CreatePolicyDto) { return this.mutate(businessId, actorId, key, 'hotel.policy.created', { id, ...dto }, async (tx) => { await this.property(tx, businessId, id); const current = await tx.hotelPropertyPolicy.aggregate({ where: { propertyId: id }, _max: { version: true } }); await tx.hotelPropertyPolicy.updateMany({ where: { propertyId: id, isActive: true }, data: { isActive: false } }); return tx.hotelPropertyPolicy.create({ data: { id: uuidv7(), propertyId: id, version: (current._max.version ?? 0) + 1, name: dto.name, cancellation: dto.cancellation as Prisma.InputJsonValue, childPolicy: dto.childPolicy as Prisma.InputJsonValue, extraBedPolicy: dto.extraBedPolicy as Prisma.InputJsonValue, paymentPolicy: dto.paymentPolicy as Prisma.InputJsonValue, idRequirements: dto.idRequirements as Prisma.InputJsonValue } }); }); }
  createRoomType(businessId: string, actorId: string, key: string, propertyId: string, dto: CreateRoomTypeDto) { return this.mutate(businessId, actorId, key, 'hotel.room_type.created', { propertyId, ...dto }, async (tx) => { await this.property(tx, businessId, propertyId); this.occupancy(dto.maxAdults, dto.maxChildren ?? 0, dto.maxOccupancy, dto.baseOccupancy ?? 2); const { amenityIds = [], ...data } = dto; return tx.hotelRoomType.create({ data: { id: uuidv7(), propertyId, ...data, amenities: { create: [...new Set(amenityIds)].map((amenityId) => ({ amenityId })) } }, include: { amenities: { include: { amenity: true } }, rooms: true } }); }); }
  updateRoomType(businessId: string, actorId: string, key: string, id: string, dto: UpdateRoomTypeDto) { return this.mutate(businessId, actorId, key, 'hotel.room_type.updated', { id, ...dto }, async (tx) => { let existing = await tx.hotelRoomType.findFirst({ where: { id, property: { businessId } } }); if (!existing) this.notFound('Room type'); const { amenityIds, ...data } = dto; this.occupancy(data.maxAdults ?? existing!.maxAdults, data.maxChildren ?? existing!.maxChildren, data.maxOccupancy ?? existing!.maxOccupancy, data.baseOccupancy ?? existing!.baseOccupancy); if (amenityIds) { await tx.hotelRoomTypeAmenity.deleteMany({ where: { roomTypeId: id } }); await tx.hotelRoomTypeAmenity.createMany({ data: [...new Set(amenityIds)].map((amenityId) => ({ roomTypeId: id, amenityId })) }); } return tx.hotelRoomType.update({ where: { id }, data, include: { amenities: { include: { amenity: true } }, rooms: true } }); }); }
  async roomSetupOptions(businessId:string) {
    const existing=await this.db.forTenant(businessId,tx=>tx.hotelAmenity.findMany());
    return {photoCategories:roomPhotoCategories,amenities:[...standardRoomAmenities.filter(option=>!existing.some(item=>item.code===option.code)),...existing.filter(item=>item.isActive).map(item=>({code:item.code,name:item.name,category:item.category}))]};
  }

  saveCategorySetup(businessId:string,actorId:string,key:string,propertyId:string,dto:SaveHotelCategorySetupDto) {
    return this.mutate(businessId,actorId,key,'hotel.category_setup.saved',{propertyId,dto},async tx=>{
      await this.property(tx,businessId,propertyId);
      const details=dto.details;
      const name=details.name.trim();
      if(name.length<2||!details.bedType.trim())throw new DomainException(ErrorCode.VALIDATION_FAILED,'Enter a category name and bed type.',HttpStatus.BAD_REQUEST);
      this.occupancy(details.maxAdults,details.maxChildren??0,details.maxOccupancy,details.baseOccupancy??2);
      await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_properties WHERE id=${propertyId}::uuid FOR UPDATE`);
      if(await tx.hotelRoomType.findFirst({where:{propertyId,name:{equals:name,mode:'insensitive'},...(dto.roomTypeId?{id:{not:dto.roomTypeId}}:{})}}))throw new DomainException(ErrorCode.VALIDATION_FAILED,'A room category with this name already exists.',HttpStatus.CONFLICT);
      if(dto.roomTypeId){
        await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_room_types WHERE id=${dto.roomTypeId}::uuid AND property_id=${propertyId}::uuid FOR UPDATE`);
        if(!await tx.hotelRoomType.findFirst({where:{id:dto.roomTypeId,propertyId}}))this.notFound('Room category');
      }
      const allowedTags=new Set([...roomPhotoCategories.map(category=>category.tag),'VIDEO']);
      if(dto.media.some(media=>!allowedTags.has(media.tag)||(!media.id&&!media.url.startsWith('/uploads/hotel/')&&!/^https?:\/\//i.test(media.url))||(media.tag==='VIDEO'&&media.isCover))||dto.media.filter(media=>media.isCover).length>1)throw new DomainException(ErrorCode.VALIDATION_FAILED,'Choose valid uploaded media and one photo cover.',HttpStatus.BAD_REQUEST);
      const edits=dto.media.filter(media=>media.id).map(media=>media.id!);const removals=dto.removeMediaIds??[];
      if(new Set(edits).size!==edits.length||edits.some(id=>removals.includes(id))||(!dto.roomTypeId&&(edits.length||removals.length)))throw new DomainException(ErrorCode.VALIDATION_FAILED,'Upload media for this category or edit its own existing media.',HttpStatus.BAD_REQUEST);
      const referenced=[...edits,...removals];
      if(referenced.length&&await tx.propertyMediaAsset.count({where:{id:{in:referenced},propertyId,roomTypeId:dto.roomTypeId!,roomId:null}})!==new Set(referenced).size)this.notFound('Category media');
      const data={...details,name,bedType:details.bedType.trim()};
      const type=dto.roomTypeId?await tx.hotelRoomType.update({where:{id:dto.roomTypeId},data}):await tx.hotelRoomType.create({data:{id:uuidv7(),propertyId,...data}});
      const scope={propertyId,roomTypeId:type.id,roomId:null};
      if(dto.amenityCodes!==undefined){
        const presets=standardRoomAmenities.filter(option=>dto.amenityCodes!.includes(option.code));
        if(presets.length)await tx.hotelAmenity.createMany({data:presets.map(option=>({id:uuidv7(),...option,isActive:true})),skipDuplicates:true});
        const amenities=dto.amenityCodes.length?await tx.hotelAmenity.findMany({where:{code:{in:dto.amenityCodes},isActive:true},select:{id:true}}):[];
        if(amenities.length!==dto.amenityCodes.length)throw new DomainException(ErrorCode.VALIDATION_FAILED,'One or more category amenities are unavailable.',HttpStatus.BAD_REQUEST);
        await tx.hotelRoomTypeAmenity.deleteMany({where:{roomTypeId:type.id}});
        if(amenities.length)await tx.hotelRoomTypeAmenity.createMany({data:amenities.map(amenity=>({roomTypeId:type.id,amenityId:amenity.id}))});
      }
      if(removals.length)await tx.propertyMediaAsset.deleteMany({where:{...scope,id:{in:removals}}});
      if(dto.media.length){
        await tx.propertyMediaAsset.updateMany({where:scope,data:{isCover:false}});
        for(const [sortOrder,media] of dto.media.entries()){
          const asset={tag:media.tag,caption:media.caption??'',isCover:media.isCover,sortOrder};
          if(media.id)await tx.propertyMediaAsset.update({where:{id:media.id},data:asset});
          else await tx.propertyMediaAsset.create({data:{id:uuidv7(),...scope,url:media.url,...asset}});
        }
      }
      const category=await tx.hotelRoomType.findUniqueOrThrow({where:{id:type.id},include:{amenities:{include:{amenity:true}},mediaAssets:{where:{roomId:null},orderBy:{sortOrder:'asc'}},rooms:{include:{mediaAssets:true}}}});
      return {id:type.id,category};
    });
  }

  copyRoom(businessId:string,actorId:string,key:string,propertyId:string,dto:CopyHotelRoomDto) {
    return this.mutate(businessId,actorId,key,'hotel.rooms.copied',{propertyId,...dto},async tx=>{
      await this.property(tx,businessId,propertyId);
      const source=await tx.hotelRoom.findFirst({where:{id:dto.sourceRoomId,propertyId}});
      if(!source)this.notFound('Source room');
      await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_room_types WHERE id=${source.roomTypeId}::uuid AND property_id=${propertyId}::uuid FOR UPDATE`);
      const category=await tx.hotelRoomType.findFirst({where:{id:source.roomTypeId,propertyId,isActive:true}});
      if(!category)this.notFound('Active room category');
      const numbers=dto.numbers.map(number=>number.trim());
      if(numbers.length!==dto.copies||numbers.some(number=>!number)||new Set(numbers).size!==numbers.length)throw new DomainException(ErrorCode.VALIDATION_FAILED,'Enter one unique room number for each copy.',HttpStatus.BAD_REQUEST);
      const duplicates=await tx.hotelRoom.findMany({where:{propertyId,number:{in:numbers}},select:{number:true}});
      if(duplicates.length)throw new DomainException(ErrorCode.VALIDATION_FAILED,`Room numbers already exist: ${duplicates.map(room=>room.number).join(', ')}`,HttpStatus.CONFLICT);
      const data=numbers.map(number=>({id:uuidv7(),propertyId,roomTypeId:source.roomTypeId,number,floor:source.floor,usesOwnMedia:false,amenityCodes:Prisma.DbNull}));
      await tx.hotelRoom.createMany({data});
      await tx.hotelRoomType.update({where:{id:category.id},data:{totalRooms:{increment:data.length}}});
      await tx.hotelInventoryDay.updateMany({where:{businessId,propertyId,roomTypeId:category.id,date:{gte:new Date(new Date().toISOString().slice(0,10))}},data:{total:{increment:data.length},version:{increment:1}}});
      const rooms=await tx.hotelRoom.findMany({where:{id:{in:data.map(room=>room.id)}},include:{mediaAssets:true},orderBy:{number:'asc'}});
      return {id:source.id,sourceRoomId:source.id,rooms};
    });
  }

  saveRoomSetup(businessId:string,actorId:string,key:string,propertyId:string,dto:SaveHotelRoomSetupDto) {
    return this.mutate(businessId,actorId,key,'hotel.room_setup.saved',{propertyId,dto},async tx=>{
      await this.property(tx,businessId,propertyId);
      const editingRoom=dto.mode==='EDIT_ROOM';
      const creatingRooms=dto.mode==='CREATE_ROOMS';
      const roomMedia=dto.mode==='ROOM_MEDIA';
      const roomMode=editingRoom||roomMedia;
      if(roomMode&&!dto.roomId)this.notFound('Room');
      if(!roomMode&&dto.roomId)throw new DomainException(ErrorCode.VALIDATION_FAILED,'Use a room editing mode for an individual room.',HttpStatus.BAD_REQUEST);
      const initialRoom=roomMode?await tx.hotelRoom.findFirst({where:{id:dto.roomId!,propertyId}}):null;
      if(roomMode&&!initialRoom)this.notFound('Room');
      const categoryIds=[...new Set([dto.roomTypeId,...(initialRoom?[initialRoom.roomTypeId]:[])])].sort();
      await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_room_types WHERE property_id=${propertyId}::uuid AND id::text IN (${Prisma.join(categoryIds)}) ORDER BY id FOR UPDATE`);
      if(roomMode)await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_rooms WHERE id=${dto.roomId!}::uuid AND property_id=${propertyId}::uuid FOR UPDATE`);
      const room=roomMode?await tx.hotelRoom.findFirst({where:{id:dto.roomId!,propertyId}}):null;
      if(roomMode&&(!room||room.roomTypeId!==initialRoom!.roomTypeId))throw new DomainException(ErrorCode.VALIDATION_FAILED,'This room changed. Reopen it and try again.',HttpStatus.CONFLICT);
      const type=await tx.hotelRoomType.findFirst({where:{id:dto.roomTypeId,propertyId,isActive:true}});
      if(!type)this.notFound('Room category');
      if(roomMedia&&(!room!.usesOwnMedia||room!.roomTypeId!==type.id))this.notFound('Room');
      if(!dto.floor.trim())throw new DomainException(ErrorCode.VALIDATION_FAILED,'Enter the floor level.',HttpStatus.BAD_REQUEST);
      const numbers=dto.numbers.map(number=>number.trim());
      if((dto.mode==='CREATE_ROOMS'&&!numbers.length)||(editingRoom&&numbers.length!==1)||(!editingRoom&&dto.mode!=='CREATE_ROOMS'&&numbers.length)||numbers.some(number=>!number)||new Set(numbers).size!==numbers.length)throw new DomainException(ErrorCode.VALIDATION_FAILED,'Enter one unique room number when editing a room.',HttpStatus.BAD_REQUEST);
      const duplicates=await tx.hotelRoom.findMany({where:{propertyId,number:{in:numbers},...(editingRoom?{id:{not:room!.id}}:{})},select:{number:true}});
      if(duplicates.length)throw new DomainException(ErrorCode.VALIDATION_FAILED,`Room numbers already exist: ${duplicates.map(item=>item.number).join(', ')}`,HttpStatus.CONFLICT);
      const mediaScope={propertyId,roomTypeId:type.id,roomId:roomMode?room!.id:null};
      const inheritAmenities=creatingRooms?dto.inheritAmenities!==false:editingRoom?dto.inheritAmenities===true:false;
      const useOwnMedia=roomMedia?Boolean(room!.usesOwnMedia):editingRoom?(dto.useOwnMedia??Boolean(room!.usesOwnMedia)):creatingRooms?Boolean(dto.useOwnMedia):true;
      if(creatingRooms&&!useOwnMedia&&dto.media.length)throw new DomainException(ErrorCode.VALIDATION_FAILED,'Enable room-specific photos before uploading room media.',HttpStatus.BAD_REQUEST);
      const inherited=editingRoom&&!room!.usesOwnMedia;
      const previousScope=roomMode?{propertyId,roomTypeId:room!.roomTypeId,roomId:room!.usesOwnMedia?room!.id:null}:mediaScope;
      const allowedTags=new Set([...roomPhotoCategories.map(category=>category.tag),'VIDEO']);
      if(dto.media.some(media=>!allowedTags.has(media.tag)||(!media.id&&!media.url.startsWith('/uploads/hotel/')&&!/^https?:\/\//i.test(media.url))||(media.tag==='VIDEO'&&media.isCover)))throw new DomainException(ErrorCode.VALIDATION_FAILED,'Choose a valid photo category, uploaded media URL and photo cover.',HttpStatus.BAD_REQUEST);
      if(dto.media.filter(media=>media.isCover).length>1)throw new DomainException(ErrorCode.VALIDATION_FAILED,'Select only one cover photo.',HttpStatus.BAD_REQUEST);
      const edits=dto.media.filter(media=>media.id).map(media=>media.id!);
      const removals=dto.removeMediaIds??[];
      if(creatingRooms&&(edits.length||removals.length))throw new DomainException(ErrorCode.VALIDATION_FAILED,'Upload photos and videos for the new room instead of selecting another room\u2019s saved media.',HttpStatus.BAD_REQUEST);
      if(new Set(edits).size!==edits.length||edits.some(id=>removals.includes(id)))throw new DomainException(ErrorCode.VALIDATION_FAILED,'Media cannot be edited and removed together.',HttpStatus.BAD_REQUEST);
      const referenced=[...edits,...removals];
      const existingMedia=referenced.length?await tx.propertyMediaAsset.findMany({where:{id:{in:referenced},...previousScope}}):[];
      if(existingMedia.length!==new Set(referenced).size)this.notFound('Room media');
      if(!roomMedia&&!inheritAmenities){
        const presets=standardRoomAmenities.filter(option=>dto.amenityCodes.includes(option.code));
        if(presets.length)await tx.hotelAmenity.createMany({data:presets.map(option=>({id:uuidv7(),...option,isActive:true})),skipDuplicates:true});
        const amenities=await tx.hotelAmenity.findMany({where:{code:{in:dto.amenityCodes},isActive:true},select:{id:true}});
        if(amenities.length!==dto.amenityCodes.length)throw new DomainException(ErrorCode.VALIDATION_FAILED,'One or more amenities are unavailable.',HttpStatus.BAD_REQUEST);
        if(!editingRoom&&!creatingRooms){
          await tx.hotelRoomTypeAmenity.deleteMany({where:{roomTypeId:type.id}});
          if(amenities.length)await tx.hotelRoomTypeAmenity.createMany({data:amenities.map(amenity=>({roomTypeId:type.id,amenityId:amenity.id}))});
        }
      }
      if(editingRoom){
        if(room!.roomTypeId!==type.id)await this.moveRoomCategory(tx,businessId,room!,type.id);
        await tx.hotelRoom.update({where:{id:room!.id},data:{number:numbers[0]!,floor:dto.floor.trim(),roomTypeId:type.id,usesOwnMedia:useOwnMedia,amenityCodes:inheritAmenities?Prisma.DbNull:dto.amenityCodes}});
        await tx.propertyMediaAsset.updateMany({where:{propertyId,roomId:room!.id},data:{roomTypeId:type.id}});
        if(!useOwnMedia)await tx.propertyMediaAsset.deleteMany({where:{propertyId,roomId:room!.id}});
      }
      if(removals.length&&!inherited)await tx.propertyMediaAsset.deleteMany({where:{id:{in:removals},...mediaScope}});
      if(dto.media.length&&!creatingRooms&&useOwnMedia){
        await tx.propertyMediaAsset.updateMany({where:mediaScope,data:{isCover:false}});
        for(const [sortOrder,media] of dto.media.entries()){
          const data={tag:media.tag,caption:media.caption??'',sortOrder,isCover:media.isCover};
          if(media.id&&!inherited)await tx.propertyMediaAsset.update({where:{id:media.id},data});
          else await tx.propertyMediaAsset.create({data:{id:uuidv7(),...mediaScope,url:media.id?existingMedia.find(item=>item.id===media.id)!.url:media.url,...data}});
        }
      }
      const roomData=creatingRooms?numbers.map(number=>({id:uuidv7(),propertyId,roomTypeId:type.id,number,floor:dto.floor.trim(),usesOwnMedia:useOwnMedia,amenityCodes:inheritAmenities?Prisma.DbNull:dto.amenityCodes})):[];
      if(roomData.length){
        await tx.hotelRoom.createMany({data:roomData});
        if(dto.media.length&&useOwnMedia)await tx.propertyMediaAsset.createMany({data:roomData.flatMap(room=>dto.media.map((media,sortOrder)=>({id:uuidv7(),propertyId,roomTypeId:type.id,roomId:room.id,url:media.url,tag:media.tag,caption:media.caption??'',isCover:media.isCover,sortOrder})))});
        await tx.hotelRoomType.update({where:{id:type.id},data:{totalRooms:{increment:roomData.length}}});
        await tx.hotelInventoryDay.updateMany({where:{businessId,propertyId,roomTypeId:type.id,date:{gte:new Date(new Date().toISOString().slice(0,10))}},data:{total:{increment:roomData.length},version:{increment:1}}});
      }
      const rooms=roomData.length?await tx.hotelRoom.findMany({where:{id:{in:roomData.map(item=>item.id)}},include:{mediaAssets:{orderBy:{sortOrder:'asc'}}},orderBy:{number:'asc'}}):[];
      const category=await tx.hotelRoomType.findUniqueOrThrow({where:{id:type.id},include:{amenities:{include:{amenity:true}},mediaAssets:{where:{roomId:null},orderBy:{sortOrder:'asc'}}}});
      return {id:type.id,rooms,category,room:roomMode?await tx.hotelRoom.findUniqueOrThrow({where:{id:room!.id},include:{mediaAssets:{orderBy:{sortOrder:'asc'}}}}):null};
    });
  }

  private async moveRoomCategory(tx:Prisma.TransactionClient,businessId:string,room:{id:string;propertyId:string;roomTypeId:string;status:string},targetTypeId:string){
    const today=new Date(new Date().toISOString().slice(0,10));
    if(await tx.hotelRoomAssignment.count({where:{roomId:room.id,status:'ACTIVE',checkOut:{gte:today}}}))throw new DomainException(ErrorCode.VALIDATION_FAILED,'Reassign this room’s active or upcoming bookings before changing its category.',HttpStatus.CONFLICT);
    const blocked=room.status==='OUT_OF_ORDER'?1:0;
    await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_inventory_days WHERE business_id=${businessId}::uuid AND room_type_id::text IN (${Prisma.join([room.roomTypeId,targetTypeId].sort())}) AND date>=CURRENT_DATE ORDER BY room_type_id,date FOR UPDATE`);
    const days=await tx.hotelInventoryDay.findMany({where:{businessId,propertyId:room.propertyId,roomTypeId:room.roomTypeId,date:{gte:today}}});
    if(days.some(day=>day.total<1||day.total-day.sold-day.held-day.blocked-day.outOfOrder<1-blocked||(blocked&&day.outOfOrder<1)))throw new DomainException(ErrorCode.VALIDATION_FAILED,'This category has committed inventory. Adjust availability before moving this room.',HttpStatus.CONFLICT);
    await tx.hotelRoomType.update({where:{id:room.roomTypeId},data:{totalRooms:{decrement:1}}});
    await tx.hotelRoomType.update({where:{id:targetTypeId},data:{totalRooms:{increment:1}}});
    await tx.hotelInventoryDay.updateMany({where:{businessId,propertyId:room.propertyId,roomTypeId:room.roomTypeId,date:{gte:today}},data:{total:{decrement:1},...(blocked?{outOfOrder:{decrement:1}}:{}),version:{increment:1}}});
    await tx.hotelInventoryDay.updateMany({where:{businessId,propertyId:room.propertyId,roomTypeId:targetTypeId,date:{gte:today}},data:{total:{increment:1},...(blocked?{outOfOrder:{increment:1}}:{}),version:{increment:1}}});
  }

  createRoom(businessId: string, actorId: string, key: string, propertyId: string, dto: CreateRoomDto) { return this.mutate(businessId, actorId, key, 'hotel.room.created', { propertyId, ...dto }, async (tx) => { const prop = await this.property(tx, businessId, propertyId); const effectiveBizId = prop.businessId || businessId; if (!await tx.hotelRoomType.findFirst({ where: { id: dto.roomTypeId, propertyId } })) this.notFound('Room type'); const room = await tx.hotelRoom.create({ data: { id: uuidv7(), propertyId, ...dto, usesOwnMedia: false, amenityCodes: Prisma.DbNull } }); await tx.hotelRoomType.update({ where: { id: dto.roomTypeId }, data: { totalRooms: { increment: 1 } } }); await tx.hotelInventoryDay.updateMany({ where: { businessId: effectiveBizId, propertyId, roomTypeId: dto.roomTypeId, date: { gte: new Date(new Date().toISOString().slice(0, 10)) } }, data: { total: { increment: 1 }, version: { increment: 1 } } }); return room; }); }
  updateRoom(businessId: string, actorId: string, key: string, id: string, dto: UpdateRoomDto) {
    return this.mutate(businessId, actorId, key, 'hotel.room.updated', { id, ...dto }, async tx => {
      await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_rooms WHERE id=${id}::uuid FOR UPDATE`);
      const existing = await tx.hotelRoom.findFirst({ where: { id, property: { businessId } }, include: { property: true } });
      if (!existing) this.notFound('Room');
      if (dto.housekeepingStatus === 'INSPECTED') {
        const proposedStatus = dto.status ?? existing!.status;
        if (proposedStatus !== 'ACTIVE' || hotelRoomReadiness({ status: existing!.status, housekeepingStatus: existing!.housekeepingStatus }) !== 'READY') {
          throw new DomainException(ErrorCode.VALIDATION_FAILED, 'A room must be active and cleaned before inspection can pass.', HttpStatus.CONFLICT);
        }
        const [assignments, activeTasks] = await Promise.all([
          tx.hotelRoomAssignment.count({ where: { businessId, roomId: id, status: 'ACTIVE' } }),
          tx.hotelHousekeepingTask.count({ where: { businessId, roomId: id, status: { in: ['TODO', 'IN_PROGRESS'] } } })
        ]);
        if (assignments) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'An assigned room cannot be passed for post-turnover inspection.', HttpStatus.CONFLICT);
        if (activeTasks) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Complete the room cleaning task before inspection.', HttpStatus.CONFLICT);
      }
      if (dto.status && dto.status !== existing!.status) {
        const delta = dto.status === 'OUT_OF_ORDER' ? 1 : -1;
        if (delta > 0) {
          const unavailable = await tx.$queryRaw<Array<{ count: bigint }>>`SELECT COUNT(*)::bigint AS count FROM hotel_inventory_days WHERE business_id=${existing!.property?.businessId ?? businessId}::uuid AND room_type_id=${existing!.roomTypeId}::uuid AND date >= CURRENT_DATE AND total - sold - held - blocked - out_of_order < 1`;
          if (Number(unavailable[0]?.count ?? 0) > 0) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Room cannot be taken out of order because one or more nights have no remaining availability', HttpStatus.CONFLICT);
        }
        await tx.hotelInventoryDay.updateMany({ where: { businessId: existing!.property?.businessId ?? businessId, roomTypeId: existing!.roomTypeId, date: { gte: new Date(new Date().toISOString().slice(0, 10)) } }, data: { outOfOrder: delta > 0 ? { increment: 1 } : { decrement: 1 }, version: { increment: 1 } } });
        await tx.outboxEvent.create({ data: { id: uuidv7(), businessId: existing!.property?.businessId ?? businessId, eventType: 'inventory.changed', aggregateId: existing!.propertyId, payload: { propertyId: existing!.propertyId, roomTypeId: existing!.roomTypeId, reason: 'ROOM_STATUS_CHANGED' } } });
      }
      return tx.hotelRoom.update({ where: { id }, data: dto });
    });
  }
  deleteRoom(businessId: string, id: string) { return this.db.forTenant(businessId, async (tx) => { let existing = await tx.hotelRoom.findFirst({ where: { id, property: { businessId } }, include: { assignments: { where: { status: 'ACTIVE' } } } }); if (!existing) this.notFound('Room'); if (existing.assignments?.length > 0) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Cannot delete room with active guest reservation', HttpStatus.CONFLICT); await tx.hotelHousekeepingTask.deleteMany({ where: { roomId: id } }); await tx.hotelRoomMaintenanceTicket.deleteMany({ where: { propertyId: existing.propertyId, roomNumber: existing.number } }); await tx.hotelRoomType.update({ where: { id: existing.roomTypeId }, data: { totalRooms: { decrement: 1 } } }); return tx.hotelRoom.delete({ where: { id } }); }); }
  deleteRoomType(businessId: string, id: string) { return this.db.forTenant(businessId, async (tx) => { let existing = await tx.hotelRoomType.findFirst({ where: { id, property: { businessId } }, include: { rooms: true } }); if (!existing) this.notFound('Room type'); if (existing.rooms?.length > 0) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Cannot delete room type assigned to active rooms. Delete or reassign rooms first.', HttpStatus.CONFLICT); await tx.hotelRoomTypeAmenity.deleteMany({ where: { roomTypeId: id } }); await tx.hotelRoomTypeRatePlan.deleteMany({ where: { roomTypeId: id } }); return tx.hotelRoomType.delete({ where: { id } }); }); }
  createRatePlan(businessId: string, actorId: string, key: string, propertyId: string, dto: CreateRatePlanDto) { return this.mutate(businessId, actorId, key, 'hotel.rate_plan.created', { propertyId, ...dto }, async (tx) => { await this.property(tx, businessId, propertyId); await this.validateRatePlan(tx, propertyId, dto); const { roomTypeIds, ...data } = dto; return tx.hotelRatePlan.create({ data: { id: uuidv7(), propertyId, ...data, advancePercent: data.advancePercent ?? 20, roomTypes: { create: [...new Set(roomTypeIds)].map((roomTypeId) => ({ roomTypeId })) } }, include: { roomTypes: true } }); }); }
  updateRatePlan(businessId: string, actorId: string, key: string, id: string, dto: UpdateRatePlanDto) { return this.mutate(businessId, actorId, key, 'hotel.rate_plan.updated', { id, ...dto }, async (tx) => { let existing = await tx.hotelRatePlan.findFirst({ where: { id, property: { businessId } } }); if (!existing) this.notFound('Rate plan'); const { roomTypeIds, ...data } = dto; await this.validateRatePlan(tx, existing!.propertyId, { ...data, roomTypeIds: roomTypeIds ?? [] }, id); if (roomTypeIds) { await tx.hotelRoomTypeRatePlan.deleteMany({ where: { ratePlanId: id } }); await tx.hotelRoomTypeRatePlan.createMany({ data: [...new Set(roomTypeIds)].map((roomTypeId) => ({ ratePlanId: id, roomTypeId })) }); } return tx.hotelRatePlan.update({ where: { id }, data, include: { roomTypes: true } }); }); }

  private async property(tx: Prisma.TransactionClient, businessId: string, id: string) {
    let value = await tx.hotelProperty.findFirst({ where: { id, businessId } });
    if (!value) this.notFound('Property');
    return value!;
  }
  private occupancy(adults: number, children: number, maximum: number, base: number) { if (!validateOccupancy(adults, children, maximum, base)) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Occupancy values are inconsistent', HttpStatus.BAD_REQUEST); }
  private async validateRatePlan(tx: Prisma.TransactionClient, propertyId: string, dto: Partial<CreateRatePlanDto>, selfId?: string) { if (dto.cancellationPolicyId && !await tx.hotelPropertyPolicy.findFirst({ where: { id: dto.cancellationPolicyId, propertyId } })) this.notFound('Cancellation policy'); if (dto.derivedFromRatePlanId) { if (dto.derivedFromRatePlanId === selfId || !await tx.hotelRatePlan.findFirst({ where: { id: dto.derivedFromRatePlanId, propertyId } })) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Invalid derived rate plan', HttpStatus.BAD_REQUEST); } if (dto.roomTypeIds?.length && await tx.hotelRoomType.count({ where: { id: { in: dto.roomTypeIds }, propertyId } }) !== new Set(dto.roomTypeIds).size) this.notFound('Room type'); }
  private notFound(name: string): never { throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, `${name} not found`, HttpStatus.NOT_FOUND); }
  private mutate<T>(businessId: string, actorId: string, key: string, eventType: string, payload: unknown, work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    const effectiveKey = key || uuidv7();
    const hash = createHash('sha256').update(JSON.stringify({ eventType, payload })).digest('hex');
    return this.db.forTenant(businessId, async (tx) => {
      const replay = await tx.idempotencyKey.findUnique({ where: { businessId_key: { businessId, key: effectiveKey } } });
      if (replay) {
        if (replay.requestHash !== hash) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Idempotency-Key was used for another request', HttpStatus.CONFLICT);
        const ctx = getAuditContext();
        if (ctx) ctx.auditRecordedCount += 1;
        return replay.responseBody as T;
      }
      const result = await work(tx);
      const aggregateId = (result as { id?: string })?.id ?? businessId;
      const json = JSON.parse(JSON.stringify(result)) as Prisma.InputJsonValue;
      await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, eventType, aggregateId, payload: { aggregateId, actorId } } });
      await this.audit?.record(
        {
          businessId,
          actorId,
          action: eventType,
          entityType: eventType.split('.')[1] ?? 'hotel',
          entityId: aggregateId,
          recordId: aggregateId,
          idempotencyKey: key || undefined,
          after: (json && typeof json === 'object' && !Array.isArray(json) ? (json as Record<string, unknown>) : { result: json }),
        },
        tx,
      );
      await tx.idempotencyKey.create({ data: { id: uuidv7(), businessId, key: effectiveKey, requestHash: hash, statusCode: 200, responseBody: json, expiresAt: new Date(Date.now() + 86_400_000) } });
      return result;
    });
  }
}
