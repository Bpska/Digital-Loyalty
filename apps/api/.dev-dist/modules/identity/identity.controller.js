"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdentityController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const public_decorator_1 = require("../../common/auth/public.decorator");
const change_password_dto_1 = require("./dto/change-password.dto");
const forgot_password_dto_1 = require("./dto/forgot-password.dto");
const reset_password_dto_1 = require("./dto/reset-password.dto");
const login_dto_1 = require("./dto/login.dto");
const otp_dto_1 = require("./dto/otp.dto");
const refresh_dto_1 = require("./dto/refresh.dto");
const register_business_dto_1 = require("./dto/register-business.dto");
const register_customer_dto_1 = require("./dto/register-customer.dto");
const update_profile_dto_1 = require("./dto/update-profile.dto");
const identity_service_1 = require("./identity.service");
let IdentityController = class IdentityController {
    identity;
    constructor(identity) {
        this.identity = identity;
    }
    registerCustomer(dto, request) {
        return this.identity.registerCustomer(dto, {
            ...(request.ip === undefined ? {} : { ipAddress: request.ip }),
            ...(request.headers['user-agent'] === undefined ? {} : { userAgent: request.headers['user-agent'] }),
        });
    }
    registerBusiness(dto, request) {
        return this.identity.registerBusiness(dto, {
            ...(request.ip === undefined ? {} : { ipAddress: request.ip }),
            ...(request.headers['user-agent'] === undefined ? {} : { userAgent: request.headers['user-agent'] }),
        });
    }
    login(dto, request) {
        return this.identity.login(dto, {
            ...(request.ip === undefined ? {} : { ipAddress: request.ip }),
            ...(request.headers['user-agent'] === undefined ? {} : { userAgent: request.headers['user-agent'] }),
        });
    }
    sendOtp(dto) {
        return this.identity.sendOtp(dto);
    }
    verifyOtp(dto, request) {
        return this.identity.verifyOtp(dto, {
            ...(request.ip === undefined ? {} : { ipAddress: request.ip }),
            ...(request.headers['user-agent'] === undefined ? {} : { userAgent: request.headers['user-agent'] }),
        });
    }
    refresh(dto) {
        return this.identity.refresh(dto);
    }
    forgotPassword(dto) {
        return this.identity.forgotPassword(dto);
    }
    resetPassword(dto) {
        return this.identity.resetPassword(dto);
    }
    // ─── Authenticated account operations ───────────────────────────────────────
    me(principal) {
        return this.identity.me(principal.userId);
    }
    updateMe(principal, dto) {
        return this.identity.updateProfile(principal.userId, dto);
    }
    changePassword(principal, dto) {
        return this.identity.changePassword(principal.userId, dto);
    }
    deleteAccount(principal) {
        return this.identity.deleteAccount(principal.userId);
    }
    // ─── Session management ──────────────────────────────────────────────────────
    listSessions(principal) {
        return this.identity.listSessions(principal.userId);
    }
    async revokeSession(principal, sessionId) {
        await this.identity.revokeSession(principal.userId, sessionId);
        return { revoked: true };
    }
    async logoutEverywhere(principal) {
        return { revokedSessions: await this.identity.logoutEverywhere(principal.userId) };
    }
};
exports.IdentityController = IdentityController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('register/customer'),
    (0, swagger_1.ApiOperation)({ summary: 'Create a customer account and mobile device session' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [register_customer_dto_1.RegisterCustomerDto, Object]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "registerCustomer", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('register/business'),
    (0, swagger_1.ApiOperation)({ summary: 'Create a business owner, business, membership, and device session' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [register_business_dto_1.RegisterBusinessDto, Object]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "registerBusiness", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('login'),
    (0, swagger_1.ApiOperation)({ summary: 'Authenticate with email and password' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [login_dto_1.LoginDto, Object]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "login", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('otp/send'),
    (0, swagger_1.ApiOperation)({ summary: 'Request OTP sign-in challenge for a registered business mobile number' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [otp_dto_1.SendOtpDto]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "sendOtp", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('otp/verify'),
    (0, swagger_1.ApiOperation)({ summary: 'Verify OTP code and authenticate business user' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [otp_dto_1.VerifyOtpDto, Object]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "verifyOtp", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('refresh'),
    (0, swagger_1.ApiOperation)({ summary: 'Rotate an opaque refresh token and issue a new access token' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [refresh_dto_1.RefreshDto]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "refresh", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('forgot-password'),
    (0, swagger_1.ApiOperation)({ summary: 'Request password reset OTP for account email' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [forgot_password_dto_1.ForgotPasswordDto]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "forgotPassword", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('reset-password'),
    (0, swagger_1.ApiOperation)({ summary: 'Confirm OTP and reset account password' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [reset_password_dto_1.ResetPasswordDto]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "resetPassword", null);
__decorate([
    (0, common_1.Get)('me'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get the current authenticated user profile' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "me", null);
__decorate([
    (0, common_1.Patch)('me'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'Update the current user account (name, phone)' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, update_profile_dto_1.UpdateProfileDto]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "updateMe", null);
__decorate([
    (0, common_1.Post)('change-password'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'Change password while authenticated (requires current password)' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, change_password_dto_1.ChangePasswordDto]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "changePassword", null);
__decorate([
    (0, common_1.Delete)('me'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'Soft-delete the current user account and revoke all sessions' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], IdentityController.prototype, "deleteAccount", null);
__decorate([
    (0, common_1.Get)('sessions'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'List the current user active device sessions' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "listSessions", null);
__decorate([
    (0, common_1.Delete)('sessions/:sessionId'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'Revoke one device session' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('sessionId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], IdentityController.prototype, "revokeSession", null);
__decorate([
    (0, common_1.Post)('logout-everywhere'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'Revoke all device sessions for the current user' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], IdentityController.prototype, "logoutEverywhere", null);
exports.IdentityController = IdentityController = __decorate([
    (0, swagger_1.ApiTags)('identity'),
    (0, common_1.Controller)(['auth', 'identity']),
    __metadata("design:paramtypes", [identity_service_1.IdentityService])
], IdentityController);
//# sourceMappingURL=identity.controller.js.map