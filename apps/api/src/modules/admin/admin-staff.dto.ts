import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import {
  PLATFORM_PERMISSIONS,
  PLATFORM_STAFF_ROLES,
  type PlatformPermission,
  type PlatformStaffRole,
} from '../../common/auth/platform-permissions';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class StaffQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
  @IsOptional() @Transform(trim) @IsString() @Length(0, 160) search?: string;
  @IsOptional() @IsIn(PLATFORM_STAFF_ROLES) role?: PlatformStaffRole;
  @IsOptional() @IsIn(['ACTIVE', 'INACTIVE']) status?: 'ACTIVE' | 'INACTIVE';
}

export class StaffOptionsDto {
  @IsOptional() @Transform(trim) @IsString() @Length(0, 160) search?: string;
}

export class CreateStaffDto {
  @IsIn(['NEW', 'EXISTING']) mode!: 'NEW' | 'EXISTING';
  @IsIn(PLATFORM_STAFF_ROLES) role!: PlatformStaffRole;

  @IsOptional()
  @IsArray()
  @IsIn(PLATFORM_PERMISSIONS, { each: true })
  permissions?: PlatformPermission[];

  @ValidateIf((o: CreateStaffDto) => o.mode === 'EXISTING')
  @IsUUID()
  userId?: string;

  @ValidateIf((o: CreateStaffDto) => o.mode === 'NEW')
  @Transform(trim)
  @IsString()
  @Length(2, 160)
  name?: string;

  @ValidateIf((o: CreateStaffDto) => o.mode === 'NEW')
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @Length(3, 320)
  email?: string;

  @ValidateIf((o: CreateStaffDto) => o.mode === 'NEW' || Boolean(o.password))
  @IsString()
  @Length(10, 128)
  @Matches(/^(?=.*[a-zA-Z])(?=.*\d).+$/s, {
    message: 'Password must include a letter and a number',
  })
  password?: string;

  @IsOptional() @Transform(trim) @IsString() @Length(0, 240) notes?: string;
  @Transform(trim) @IsString() @Length(3, 500) reason!: string;
}

export class UpdateStaffDto {
  @IsOptional() @Transform(trim) @IsString() @Length(2, 160) name?: string;
  @IsOptional() @IsIn(PLATFORM_STAFF_ROLES) role?: PlatformStaffRole;

  @IsOptional()
  @IsArray()
  @IsIn(PLATFORM_PERMISSIONS, { each: true })
  permissions?: PlatformPermission[];

  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional()
  @IsString()
  @Length(10, 128)
  @Matches(/^(?=.*[a-zA-Z])(?=.*\d).+$/s, {
    message: 'Password must include a letter and a number',
  })
  password?: string;
  @IsOptional() @Transform(trim) @IsString() @Length(0, 240) notes?: string;
  @Transform(trim) @IsString() @Length(3, 500) reason!: string;
}
