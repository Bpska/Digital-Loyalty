import type { ClientPlatform, MembershipRole, PlatformRole } from '@prisma/client';
export interface ClientMetadata {
    deviceId: string;
    platform: ClientPlatform;
    appVersion?: string;
    ipAddress?: string;
    userAgent?: string;
}
export interface TokenPair {
    accessToken: string;
    refreshToken: string;
    accessTokenExpiresIn: number;
    refreshTokenExpiresAt: string;
}
export interface AuthenticatedUser {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    platformRole: PlatformRole;
    business: {
        id: string;
        name: string;
        role: MembershipRole;
        category?: string | null;
    } | null;
    businesses?: Array<{
        id: string;
        name: string;
        role: MembershipRole;
        category?: string | null;
    }>;
}
export interface AuthenticationResult {
    user: AuthenticatedUser;
    tokens: TokenPair;
}
