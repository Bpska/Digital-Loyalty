import { ClientPlatform } from '@prisma/client';
export declare class RegisterBusinessDto {
    name: string;
    email: string;
    phone: string;
    password: string;
    businessName: string;
    address?: string;
    category: string;
    deviceId: string;
    platform: ClientPlatform;
    appVersion?: string;
}
