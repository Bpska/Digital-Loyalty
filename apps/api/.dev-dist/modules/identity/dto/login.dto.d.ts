import { ClientPlatform } from '@prisma/client';
export declare class LoginDto {
    email: string;
    password: string;
    deviceId?: string;
    platform?: ClientPlatform;
    appVersion?: string;
}
