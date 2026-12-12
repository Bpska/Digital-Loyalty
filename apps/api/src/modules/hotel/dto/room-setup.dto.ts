import { Type } from 'class-transformer';
import { OmitType, PickType } from '@nestjs/swagger';
import { CreateRoomTypeDto } from './hotel.dto';
import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsBoolean, IsDefined, IsIn, IsInt, IsObject, IsOptional, IsString, IsUUID, Length, Max, Min, ValidateNested } from 'class-validator';

class RoomSetupMediaDto {
  @IsOptional() @IsUUID() id?: string;
  @IsString() @Length(1, 512) url!: string;
  @IsString() @Length(1, 60) tag!: string;
  @IsOptional() @IsString() @Length(0, 240) caption?: string;
  @IsBoolean() isCover!: boolean;
}

export class SaveHotelRoomSetupDto {
  @IsIn(['CREATE_ROOMS', 'CATEGORY_DETAILS', 'ROOM_MEDIA', 'EDIT_ROOM']) mode!: 'CREATE_ROOMS' | 'CATEGORY_DETAILS' | 'ROOM_MEDIA' | 'EDIT_ROOM';
  @IsOptional() @IsUUID() roomId?: string;
  @IsUUID() roomTypeId!: string;
  @IsArray() @ArrayMaxSize(50) @ArrayUnique() @IsString({each:true}) @Length(1,40,{each:true}) numbers!: string[];
  @IsString() @Length(1,40) floor!: string;
  @IsArray() @ArrayMaxSize(100) @ArrayUnique() @IsString({each:true}) @Length(1,64,{each:true}) amenityCodes!: string[];
  @IsOptional() @IsBoolean() inheritAmenities?: boolean;
  @IsOptional() @IsBoolean() useOwnMedia?: boolean;
  @IsArray() @ArrayMaxSize(50) @ValidateNested({each:true}) @Type(()=>RoomSetupMediaDto) media!: RoomSetupMediaDto[];
  @IsOptional() @IsArray() @ArrayMaxSize(50) @ArrayUnique() @IsUUID('all',{each:true}) removeMediaIds?: string[];
}

export class CopyHotelRoomDto {
  @IsUUID() sourceRoomId!: string;
  @IsInt() @Min(1) @Max(50) copies!: number;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(50) @ArrayUnique() @IsString({each:true}) @Length(1,40,{each:true}) numbers!: string[];
}

class CategoryDetailsDto extends OmitType(CreateRoomTypeDto, ['amenityIds'] as const) {}

export class SaveHotelCategorySetupDto extends PickType(SaveHotelRoomSetupDto, ['media','removeMediaIds'] as const) {
  @IsOptional() @IsUUID() roomTypeId?: string;
  @IsDefined() @IsObject() @ValidateNested() @Type(()=>CategoryDetailsDto) details!: CategoryDetailsDto;
  @IsOptional() @IsArray() @ArrayMaxSize(100) @ArrayUnique() @IsString({each:true}) @Length(1,64,{each:true}) amenityCodes?: string[];
}
