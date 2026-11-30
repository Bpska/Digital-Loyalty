import { ClientPlatform } from '@prisma/client';
export declare class RegisterCustomerDto {
    name: string;
    email: string;
    phone: string;
    password: string;
    deviceId: string;
    platform: ClientPlatform;
    appVersion?: string;
}
