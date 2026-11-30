import { ClientPlatform } from '@prisma/client';
export declare class SendOtpDto {
    phone: string;
}
export declare class VerifyOtpDto {
    phone: string;
    otp: string;
    deviceId?: string;
    platform?: ClientPlatform;
    appVersion?: string;
}
