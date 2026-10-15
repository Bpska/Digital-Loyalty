import { ApiProperty,ApiPropertyOptional } from '@nestjs/swagger';
import { HotelFolioChargeType,HotelHousekeepingPriority,HotelHousekeepingTaskStatus,PaymentMethod } from '@prisma/client';
import { Type } from 'class-transformer';
import { ArrayMinSize,IsArray,IsBoolean,IsEnum,IsNumber,IsOptional,IsString,IsUUID,Length,Min,ValidateNested } from 'class-validator';
class RoomAssignmentDto{@ApiProperty()@IsUUID()bookingRoomId!:string;@ApiProperty()@IsUUID()roomId!:string;}
export class AssignHotelRoomsDto{@ApiProperty({type:[RoomAssignmentDto]})@IsArray()@ArrayMinSize(1)@ValidateNested({each:true})@Type(()=>RoomAssignmentDto)assignments!:RoomAssignmentDto[];}
export class CheckInHotelDto{@ApiProperty()@IsBoolean()identityVerified!:boolean;@ApiPropertyOptional()@IsOptional()@IsString()@Length(0,2000)guestNotes?:string;}
export class AddFolioChargeDto{@ApiProperty({enum:HotelFolioChargeType})@IsEnum(HotelFolioChargeType)type!:HotelFolioChargeType;@ApiProperty()@IsString()@Length(2,240)description!:string;@ApiProperty()@IsNumber()@Min(0.001)quantity!:number;@ApiProperty()@IsNumber()@Min(0)unitPrice!:number;@ApiPropertyOptional()@IsOptional()@IsNumber()@Min(0)taxAmount?:number;}
export class AddFolioPaymentDto{@ApiProperty({enum:PaymentMethod})@IsEnum(PaymentMethod)method!:PaymentMethod;@ApiProperty()@IsNumber()@Min(0.01)amount!:number;@ApiPropertyOptional()@IsOptional()@IsString()@Length(1,160)reference?:string;}
export class UpdateHousekeepingTaskDto{@ApiProperty({enum:HotelHousekeepingTaskStatus})@IsEnum(HotelHousekeepingTaskStatus)status!:HotelHousekeepingTaskStatus;@ApiPropertyOptional({enum:HotelHousekeepingPriority})@IsOptional()@IsEnum(HotelHousekeepingPriority)priority?:HotelHousekeepingPriority;@ApiPropertyOptional()@IsOptional()@IsString()@Length(0,1000)notes?:string;}
