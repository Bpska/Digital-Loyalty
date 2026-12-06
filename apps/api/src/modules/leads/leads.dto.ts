import { Transform, Type } from 'class-transformer';
import { PartialType } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsEmail, IsIn, IsInt, IsISO8601, IsOptional, IsString, IsUUID, Length, Max, Min, Matches } from 'class-validator';
export const INTERESTS = ['NOT_ASSESSED','INTERESTED','MAYBE_INTERESTED','NOT_INTERESTED'] as const;
export const STAGES = ['NEW','CONTACTED','FOLLOW_UP','CONVERTED','CLOSED'] as const;
export const RESULTS = ['ANSWERED','NO_ANSWER','BUSY','WRONG_NUMBER','CALLBACK_REQUESTED'] as const;
export const METRICS = ['total','new','attempts','reached','interested','notInterested','due','converted'] as const;
export const BUSINESS_METRICS = ['totalRegistered','newRegistrations','businessesPaid','paymentsReceived','activeBusinesses','deactivatedBusinesses'] as const;
export type BusinessOverviewMetric = typeof BUSINESS_METRICS[number];
const trim = ({ value }: {value: unknown}) => typeof value === 'string' ? value.trim() : value;
export class LeadContactDto {
  @IsOptional() @Transform(trim) @IsString() @Length(7,30) @Matches(/^[+\d\s().-]+$/) phone?: string;
  @IsOptional() @Transform(trim) @IsEmail() @Length(3,320) email?: string;
}
export class CreateLeadDto extends LeadContactDto {
  @Transform(trim) @IsString() @Length(2,160) contactName!: string;
  @IsOptional() @Transform(trim) @IsString() @Length(0,200) company?: string;
  @Transform(trim) @IsString() @Length(1,120) source!: string;
  @Transform(trim) @IsString() @Length(1,160) product!: string;
  @IsOptional() @IsUUID() assignedUserId?: string | null;
  @IsOptional() @IsString() @Length(0,5000) notes?: string;
  @IsOptional() @IsBoolean() doNotContact?: boolean;
}
export class UpdateLeadDto extends PartialType(CreateLeadDto) {
  @IsOptional() @IsIn(INTERESTS) interest?: string;
  @IsOptional() @IsIn(STAGES) stage?: string;
  @IsOptional() @IsISO8601() nextFollowUpAt?: string | null;
}
export class AssignLeadDto { @IsOptional() @IsUUID() assignedUserId?: string | null; }
export class LeadPermissionsDto {
  @IsArray() @IsIn(['leads:read','leads:create','leads:edit','leads:assign','leads:call','leads:overview'],{each:true}) permissions!: string[];
  @IsString() @Length(3,500) reason!: string;
}
export class LogLeadCallDto {
  @IsUUID() operationId!: string;
  @IsISO8601() calledAt!: string;
  @IsIn(RESULTS) result!: string;
  @IsOptional() @IsIn(INTERESTS) interest?: string;
  @IsOptional() @IsString() @Length(0,5000) notes?: string;
  @IsOptional() @IsISO8601() nextFollowUpAt?: string | null;
  @IsOptional() @IsIn(STAGES) stage?: string;
}
export class LeadQueryDto {
  @IsOptional() @Type(()=>Number) @IsInt() @Min(1) @Max(100000) page = 1;
  @IsOptional() @Type(()=>Number) @IsInt() @Min(1) @Max(100) limit = 20;
  @IsOptional() @Transform(trim) @IsString() @Length(0,160) search?: string;
  @IsOptional() @IsISO8601() from?: string;
  @IsOptional() @IsISO8601() to?: string;
  @IsOptional() @IsUUID() assignedUserId?: string;
  @IsOptional() @IsString() @Length(0,120) source?: string;
  @IsOptional() @IsString() @Length(0,160) product?: string;
  @IsOptional() @IsIn(INTERESTS) interest?: string;
  @IsOptional() @IsIn(STAGES) stage?: string;
  @IsOptional() @IsIn(['calling']) queue?: string;
  @IsOptional() @IsIn(METRICS) metric?: typeof METRICS[number];
  @IsOptional() @IsIn(BUSINESS_METRICS) businessMetric?: BusinessOverviewMetric;
}
