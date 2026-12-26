import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsEmail, IsInt, IsLatitude, IsLongitude, IsNotEmpty, IsObject, IsOptional, IsString, IsUUID, Length, MaxLength, Min, Max, Matches } from 'class-validator';

export class SetVibeReactionDto {
  @IsOptional() @IsBoolean() liked?: boolean;
  @IsOptional() @IsBoolean() saved?: boolean;
}

export class CreateVibeCommentDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString() @Length(1, 1000) body!: string;
}

export class CouponQueryDto {
  @IsOptional() @IsUUID() businessId?: string;
}

export class ValidateCouponDto {
  @IsUUID() businessId!: string;
  @IsString() @Length(1, 64) code!: string;
  @Matches(/^\d{1,12}(\.\d{1,2})?$/) subtotal!: string;
}

export class CustomerPageDto {
  @IsOptional() @IsUUID() cursor?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit = 25;
  @IsOptional() @IsUUID() business?: string;
}

export class NearbyBranchesQueryDto {
  @IsOptional() @Matches(/^(branches|businesses)(?::[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})?$/) directoryPage?: string;
  @IsOptional() @IsString() branchId?: string;
  @IsOptional() @IsString() businessId?: string;
  @IsOptional() @Type(() => Number) @IsLatitude() latitude?: number;
  @IsOptional() @Type(() => Number) @IsLongitude() longitude?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 50;
  @IsOptional() @Type(() => Number) @IsLatitude() north?: number;
  @IsOptional() @Type(() => Number) @IsLatitude() south?: number;
  @IsOptional() @Type(() => Number) @IsLongitude() east?: number;
  @IsOptional() @Type(() => Number) @IsLongitude() west?: number;
}

export class UpdateCustomerProfileDto {
  @IsString() @Length(1, 160) name!: string;
  @IsEmail() email!: string;
  @IsOptional() @IsString() @Length(7, 20) phone?: string;
  @IsOptional() @IsUUID() emailChallengeId?: string;
  @IsOptional() @Matches(/^\d{6}$/) emailCode?: string;
}

export class ChangeCustomerPasswordDto {
  @IsString() @IsNotEmpty() currentPassword!: string;
  @IsString() @Length(8, 128) newPassword!: string;
}

export class SupportMessageDto {
  @IsString() @Length(1, 2000) message!: string;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsString() preferredChannel?: string;
  @IsOptional() @IsString() attachmentUrl?: string;
  @IsOptional() @IsString() businessId?: string;
}

export class RegisterPushDeviceDto {
  @IsString() @Length(1, 512) token!: string;
  @IsString() @MaxLength(20) platform!: string;
}

export class GenerateReviewDto {
  @IsUUID() businessId!: string;
  @IsInt() @Min(1) @Max(5) rating!: number;
}

export class TrackReviewDto {
  @IsUUID() reviewGenerationId!: string;
  @IsOptional() @IsString() @MaxLength(2000) selectedReview?: string;
}

export class SubmitCheckInDto {
  @IsUUID() businessId!: string;
  @IsUUID() branchId!: string;
  @IsString() @Length(1, 512) token!: string;
  @IsOptional() @IsLatitude() latitude?: number;
  @IsOptional() @IsLongitude() longitude?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) billAmount?: number;
}

export class SubmitVibeReviewDto {
  @IsOptional() @IsString() businessId?: string;
  @IsOptional() @IsString() branchId?: string;
  @IsOptional() @IsString() guestName?: string;
  @IsInt() @Min(1) @Max(5) rating!: number;
  @IsOptional() @IsArray() @IsString({ each: true }) vibeTags?: string[];
  @IsOptional() @IsObject() dimensionRatings?: Record<string, number>;
  @IsOptional() @IsString() @MaxLength(2000) comment?: string;
  @IsOptional() @IsString() @MaxLength(200) stayDetails?: string;
  @IsOptional() @IsString() @MaxLength(7_000_000) image?: string;
}

export class VibeOverviewQueryDto {
  @IsOptional() @IsString() businessId?: string;
}

export class CircleFollowingDto {
  @IsArray() @ArrayMaxSize(100) @IsUUID('all', { each: true }) userIds!: string[];
}

export class CirclePicksDto {
  @IsArray() @ArrayMaxSize(130) @IsUUID('all', { each: true }) branchIds!: string[];
}

export class LoyaltyFrequencyQueryDto {
  @IsOptional() @IsString() businessId?: string;
  @IsOptional() @IsString() timeRange?: string;
}
