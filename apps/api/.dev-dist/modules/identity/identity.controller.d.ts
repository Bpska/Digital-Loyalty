import type { FastifyRequest } from 'fastify';
import type { AuthPrincipal } from '../../common/http/request-context';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { LoginDto } from './dto/login.dto';
import { SendOtpDto, VerifyOtpDto } from './dto/otp.dto';
import { RefreshDto } from './dto/refresh.dto';
import { RegisterBusinessDto } from './dto/register-business.dto';
import { RegisterCustomerDto } from './dto/register-customer.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { IdentityService } from './identity.service';
export declare class IdentityController {
    private readonly identity;
    constructor(identity: IdentityService);
    registerCustomer(dto: RegisterCustomerDto, request: FastifyRequest): Promise<import("./identity.types").AuthenticationResult>;
    registerBusiness(dto: RegisterBusinessDto, request: FastifyRequest): Promise<import("./identity.types").AuthenticationResult>;
    login(dto: LoginDto, request: FastifyRequest): Promise<import("./identity.types").AuthenticationResult>;
    sendOtp(dto: SendOtpDto): Promise<{
        sent: true;
        phone: string;
    }>;
    verifyOtp(dto: VerifyOtpDto, request: FastifyRequest): Promise<import("./identity.types").AuthenticationResult>;
    refresh(dto: RefreshDto): Promise<import("./identity.types").TokenPair>;
    forgotPassword(dto: ForgotPasswordDto): Promise<{
        success: boolean;
        resetToken: string;
    }>;
    resetPassword(dto: ResetPasswordDto): Promise<{
        success: boolean;
        message: string;
    }>;
    me(principal: AuthPrincipal): Promise<{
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
    updateMe(principal: AuthPrincipal, dto: UpdateProfileDto): Promise<{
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
    changePassword(principal: AuthPrincipal, dto: ChangePasswordDto): Promise<{
        success: true;
    }>;
    deleteAccount(principal: AuthPrincipal): Promise<{
        deleted: true;
    }>;
    listSessions(principal: AuthPrincipal): import(".prisma/client").Prisma.PrismaPromise<{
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
    revokeSession(principal: AuthPrincipal, sessionId: string): Promise<{
        revoked: true;
    }>;
    logoutEverywhere(principal: AuthPrincipal): Promise<{
        revokedSessions: number;
    }>;
}
