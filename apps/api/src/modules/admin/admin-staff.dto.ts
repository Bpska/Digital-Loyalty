import { Transform, Type } from "class-transformer";
import { MembershipRole } from "@prisma/client";
import {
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
} from "class-validator";

export const STAFF_ROLES = [
  "ADMIN",
  "MANAGER",
  "CASHIER",
  "KITCHEN",
  "STAFF",
] as const;
const trim = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

export class StaffQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
  @IsOptional() @Transform(trim) @IsString() @Length(0, 160) search?: string;
  @IsOptional() @IsUUID() businessId?: string;
  @IsOptional() @IsIn(Object.values(MembershipRole)) role?: MembershipRole;
  @IsOptional() @IsIn(["ACTIVE", "INACTIVE"]) status?: "ACTIVE" | "INACTIVE";
}
export class StaffOptionsDto {
  @IsOptional() @Transform(trim) @IsString() @Length(0, 160) search?: string;
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(0, 160)
  businessSearch?: string;
}
export class CreateStaffDto {
  @IsIn(["EXISTING", "NEW"]) mode!: "EXISTING" | "NEW";
  @IsUUID() businessId!: string;
  @IsIn(STAFF_ROLES) role!: Exclude<MembershipRole, "OWNER">;
  @ValidateIf((o) => o.mode === "EXISTING") @IsUUID() userId?: string;
  @ValidateIf((o) => o.mode === "NEW")
  @Transform(trim)
  @IsString()
  @Length(2, 160)
  name?: string;
  @ValidateIf((o) => o.mode === "NEW")
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @Length(3, 320)
  email?: string;
  @ValidateIf((o) => o.mode === "NEW")
  @IsString()
  @Length(12, 128)
  @Matches(/^(?=.*[a-zA-Z])(?=.*\d).+$/s, {
    message: "Password must include a letter and a number",
  })
  password?: string;
  @Transform(trim) @IsString() @Length(5, 500) reason!: string;
}
export class UpdateStaffDto {
  @IsOptional() @IsIn(STAFF_ROLES) role?: Exclude<MembershipRole, "OWNER">;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @Transform(trim) @IsString() @Length(5, 500) reason!: string;
}
