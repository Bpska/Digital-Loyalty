import { ApiProperty,ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional,IsString,Length } from 'class-validator';
export class VerifyHotelPaymentDto{@ApiProperty()@IsString() razorpayOrderId!:string;@ApiProperty()@IsString() razorpayPaymentId!:string;@ApiProperty()@IsString()@Length(64,64) razorpaySignature!:string;}
export class CancelHotelBookingDto{@ApiPropertyOptional()@IsOptional()@IsString()@Length(2,500) reason?:string;}
