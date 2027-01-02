import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, IsUUID, Length, Max, Min, Matches, ValidateNested, MaxLength, ArrayMaxSize, IsObject, IsISO8601 } from 'class-validator';
class ModifierDto { @ApiProperty() @IsString() @Length(1,120) name!: string; @ApiProperty() @Matches(/^-?\d+(\.\d{1,2})?$/) priceDelta!: string; @ApiPropertyOptional() @IsOptional() @IsUUID() ingredientVariantId?: string; @ApiPropertyOptional() @IsOptional() @Matches(/^\d+(\.\d{1,4})?$/) ingredientQty?: string; }
export class CreateModifierGroupDto { @ApiProperty() @IsString() @Length(1,120) name!: string; @ApiProperty() @IsIn(['SINGLE','MULTIPLE']) selectionMode!: 'SINGLE'|'MULTIPLE'; @ApiProperty() @IsInt() @Min(0) minSelections!: number; @ApiProperty() @IsInt() @Min(1) maxSelections!: number; @ApiProperty() @IsBoolean() isRequired!: boolean; @ApiProperty({type:[ModifierDto]}) @IsArray() @ArrayMinSize(1) @ValidateNested({each:true}) @Type(()=>ModifierDto) modifiers!: ModifierDto[]; }
class RecipeLineDto { @ApiProperty() @IsUUID() ingredientVariantId!: string; @ApiProperty() @IsUUID() unitId!: string; @ApiProperty() @Matches(/^\d+(\.\d{1,4})?$/) quantity!: string; @ApiPropertyOptional() @IsOptional() @Matches(/^\d+(\.\d{1,4})?$/) wastagePct?: string; }
export class UpsertRecipeDto { @ApiProperty() @IsUUID() itemId!: string; @ApiProperty() @Matches(/^\d+(\.\d{1,4})?$/) yieldQuantity!: string; @ApiProperty({type:[RecipeLineDto]}) @IsArray() @ArrayMinSize(1) @ValidateNested({each:true}) @Type(()=>RecipeLineDto) lines!: RecipeLineDto[]; }
export class AttachModifierGroupDto { @ApiProperty() @IsUUID() groupId!: string; @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) sortOrder?: number; }
export class TransferTableDto { @ApiProperty() @IsUUID() targetTableId!: string; }
export class MergeSessionDto { @ApiProperty() @IsUUID() sourceSessionId!: string; }
class SettleBillItemDto {
  @ApiPropertyOptional() @IsOptional() @IsString() id?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() itemId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() variantId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() name?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() @Min(0) qty?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() @Min(0) quantity?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() @Min(0) price?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() note?: string;
}
export class PreviewBillDto {
  @ApiPropertyOptional() @IsOptional() @IsString() customerPhone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() tableId?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() @Min(0) discountAmount?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(100) discountPercent?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() branchId?: string;
  @ApiPropertyOptional({ type: [SettleBillItemDto] }) @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => SettleBillItemDto) items?: SettleBillItemDto[];
  @ApiPropertyOptional() @IsOptional() @IsString() couponCode?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(0) redeemPoints?: number;
  @ApiPropertyOptional() @IsOptional() @IsUUID() stampClaimId?: string;
}

export class SettleBillDto extends PreviewBillDto {
  @ApiPropertyOptional() @IsOptional() @IsString() invoiceNo?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() @Min(0) grandTotal?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() @Min(0) expectedTotal?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() paymentMode?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() @Min(0) cashTendered?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() @Min(0) amountPaid?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() paymentReference?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() reference?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() idempotencyKey?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() checkoutId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() customerName?: string;
  // Cached POS clients send this separately alongside the complete discountAmount.
  @ApiPropertyOptional({ deprecated: true }) @IsOptional() @Type(() => Number) @IsNumber() @Min(0) extraDiscountAmount?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() upiConfirmed?: boolean;
  // The cashier's tick that the money arrived.
  @ApiPropertyOptional() @IsOptional() @IsBoolean() paymentReceived?: boolean;
  // Counter bills only: collected by the guest, or sent with a delivery app.
  @ApiPropertyOptional({ enum: ['TAKEAWAY', 'DELIVERY'] }) @IsOptional() @IsIn(['TAKEAWAY', 'DELIVERY']) orderType?: 'TAKEAWAY' | 'DELIVERY';
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 60) deliveryApp?: string;
}

export class BillDraftDto {
  @IsUUID() branchId!: string;
  @IsString() @Length(1, 64) tableId!: string;
  @IsObject() payload!: Record<string, unknown>;
}

export class StampOfferDto {
  @IsString() @Length(2, 120) title!: string;
  @Type(() => Number) @IsInt() @Min(2) @Max(20) stampsRequired!: number;
  @IsIn(['AMOUNT', 'PERCENT', 'ITEM']) rewardType!: 'AMOUNT' | 'PERCENT' | 'ITEM';
  @IsString() @Length(2, 120) rewardText!: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(100000) rewardValue?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(100000) minBill?: number;
  @IsOptional() @IsBoolean() oncePerDay?: boolean;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(1000000) claimLimit?: number;
  @IsISO8601() endsAt!: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(730) daysToComplete!: number;
}

export class ExtendStampOfferDto {
  @IsISO8601() endsAt!: string;
}

export class SoldOutDto {
  @IsBoolean() soldOut!: boolean;
}

export class RefundBillDto {
  @IsString() @Length(3, 200) reason!: string;
}

export class ShareTableDto {
  @Type(() => Number) @IsInt() @Min(1) @Max(50) seated!: number;
  @Type(() => Number) @IsInt() @Min(1) @Max(50) joining!: number;
}

export class SaveDiningAreasDto {
  @IsOptional() @IsString() branchId?: string;
  @IsArray() @ArrayMaxSize(30) @IsString({ each: true }) @MaxLength(40, { each: true }) areas!: string[];
}
