import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
  ArrayMinSize,
  ArrayUnique,
} from 'class-validator';
import { PlatformRole } from '@prisma/client';

export const AGENT_SCOPES = [
  'health:read',
  'stats:read',
  'businesses:read',
  'users:read',
  'audit:read',
] as const;

export class UpdateAccessDto {
  @IsIn(Object.values(PlatformRole)) role!: PlatformRole;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsString() @Length(5, 500) reason!: string;
}

export class CreateAgentDto {
  @IsString() @Length(2, 80) name!: string;
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsIn(AGENT_SCOPES, { each: true })
  scopes!: string[];
  @IsInt() @Min(1) @Max(90) expiresInDays = 30;
}

export class RevokeAgentDto {
  @IsString() @Length(5, 500) reason!: string;
}
