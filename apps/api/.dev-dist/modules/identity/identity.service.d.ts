import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Environment } from '../../config/environment';
import { PrismaService } from '../../database/prisma.service';
import { SetupService } from '../setup/setup.service';
import type { LoginDto } from './dto/login.dto';
import type { SendOtpDto, VerifyOtpDto } from './dto/otp.dto';
import type { RefreshDto } from './dto/refresh.dto';
import type { RegisterBusinessDto } from './dto/register-business.dto';
import type { RegisterCustomerDto } from './dto/register-customer.dto';
import type { ChangePasswordDto } from './dto/change-password.dto';
import type { UpdateProfileDto } from './dto/update-profile.dto';
import type { ForgotPasswordDto } from './dto/forgot-password.dto';
import type { ResetPasswordDto } from './dto/reset-password.dto';
import type { AuthenticationResult, ClientMetadata, TokenPair } from './identity.types';
export declare class IdentityService {
    private readonly prisma;
    private readonly jwt;
    private readonly config;
    private readonly setup;
    constructor(prisma: PrismaService, jwt: JwtService, config: ConfigService<Environment, true>, setup: SetupService);
    registerCustomer(dto: RegisterCustomerDto, network: Pick<ClientMetadata, 'ipAddress' | 'userAgent'>): Promise<AuthenticationResult>;
    private phoneLookupCandidates;
    registerBusiness(dto: RegisterBusinessDto, network: Pick<ClientMetadata, 'ipAddress' | 'userAgent'>): Promise<AuthenticationResult>;
    login(dto: LoginDto, network: Pick<ClientMetadata, 'ipAddress' | 'userAgent'>): Promise<AuthenticationResult>;
    sendOtp(dto: SendOtpDto): Promise<{
        sent: true;
        phone: string;
    }>;
    verifyOtp(dto: VerifyOtpDto, network: Pick<ClientMetadata, 'ipAddress' | 'userAgent'>): Promise<AuthenticationResult>;
    refresh(dto: RefreshDto): Promise<TokenPair>;
    listSessions(userId: string): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        deviceId: string;
        platform: import(".prisma/client").$Enums.ClientPlatform;
        appVersion: string | null;
        ipAddress: string | null;
        userAgent: string | null;
        expiresAt: Date;
        lastUsedAt: Date;
        createdAt: Date;
    }[]>;
    revokeSession(userId: string, sessionId: string): Promise<void>;
    logoutEverywhere(userId: string): Promise<number>;
    me(userId: string): Promise<{
        id: string;
        createdAt: Date;
        email: string | null;
        phone: string | null;
        name: string;
        platformRole: import(".prisma/client").$Enums.PlatformRole;
        memberships: ({
            business: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                deletedAt: Date | null;
                legalName: string | null;
                slug: string;
                category: string | null;
                gstin: string | null;
                timezone: string;
                currency: string;
                status: import(".prisma/client").$Enums.BusinessStatus;
                switchAutoApprove: boolean;
            };
        } & {
            id: string;
            userId: string;
            createdAt: Date;
            updatedAt: Date;
            isActive: boolean;
            deletedAt: Date | null;
            businessId: string;
            role: import(".prisma/client").$Enums.MembershipRole;
        })[];
    }>;
    updateProfile(userId: string, dto: UpdateProfileDto): Promise<{
        id: string;
        createdAt: Date;
        email: string | null;
        phone: string | null;
        name: string;
        platformRole: import(".prisma/client").$Enums.PlatformRole;
        memberships: ({
            business: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                deletedAt: Date | null;
                legalName: string | null;
                slug: string;
                category: string | null;
                gstin: string | null;
                timezone: string;
                currency: string;
                status: import(".prisma/client").$Enums.BusinessStatus;
                switchAutoApprove: boolean;
            };
        } & {
            id: string;
            userId: string;
            createdAt: Date;
            updatedAt: Date;
            isActive: boolean;
            deletedAt: Date | null;
            businessId: string;
            role: import(".prisma/client").$Enums.MembershipRole;
        })[];
    }>;
    changePassword(userId: string, dto: ChangePasswordDto): Promise<{
        success: true;
    }>;
    deleteAccount(userId: string): Promise<{
        deleted: true;
    }>;
    private createSession;
    private signAccessToken;
    forgotPassword(dto: ForgotPasswordDto): Promise<{
        success: boolean;
        resetToken: string;
    }>;
    resetPassword(dto: ResetPasswordDto): Promise<{
        success: boolean;
        message: string;
    }>;
    private toAuthenticatedUser;
    private clientMetadata;
    private newRefreshToken;
    private hashToken;
    private refreshExpiry;
    private tokenPair;
}
