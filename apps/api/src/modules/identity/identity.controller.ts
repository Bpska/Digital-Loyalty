import { ForbiddenException } from '@nestjs/common';
import { Body, Controller, Delete, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { FastifyRequest } from 'fastify';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { Public } from '../../common/auth/public.decorator';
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
import { SwitchBusinessDto } from './dto/switch-business.dto';
import { AddBusinessDto } from './dto/add-business.dto';
import { IdentityService } from './identity.service';
import { UploadProfilePhotoDto } from './dto/upload-profile-photo.dto';

@ApiTags('identity')
@Controller(['auth', 'identity'])
export class IdentityController {
  constructor(private readonly identity: IdentityService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000, blockDuration: 300_000 } })
  @Post('register/customer')
  @ApiOperation({ summary: 'Create a customer account and mobile device session' })
  registerCustomer(@Body() dto: RegisterCustomerDto, @Req() request: FastifyRequest) {
    return this.identity.registerCustomer(dto, {
      ...(request.ip === undefined ? {} : { ipAddress: request.ip }),
      ...(request.headers['user-agent'] === undefined ? {} : { userAgent: request.headers['user-agent'] }),
    });
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000, blockDuration: 300_000 } })
  @Post('register/business')
  @ApiOperation({ summary: 'Create a business owner, business, membership, and device session' })
  registerBusiness(@Body() dto: RegisterBusinessDto, @Req() request: FastifyRequest) {
    return this.identity.registerBusiness(dto, {
      ...(request.ip === undefined ? {} : { ipAddress: request.ip }),
      ...(request.headers['user-agent'] === undefined ? {} : { userAgent: request.headers['user-agent'] }),
    });
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000, blockDuration: 300_000 } })
  @Post('login')
  @ApiOperation({ summary: 'Authenticate with email and password' })
  login(@Body() dto: LoginDto, @Req() request: FastifyRequest) {
    return this.identity.login(dto, {
      ...(request.ip === undefined ? {} : { ipAddress: request.ip }),
      ...(request.headers['user-agent'] === undefined ? {} : { userAgent: request.headers['user-agent'] }),
    });
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000, blockDuration: 300_000 } })
  @Post('otp/send')
  @ApiOperation({ summary: 'Request OTP sign-in challenge for a registered business mobile number' })
  sendOtp(@Body() dto: SendOtpDto) {
    return this.identity.sendOtp(dto);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000, blockDuration: 300_000 } })
  @Post('otp/verify')
  @ApiOperation({ summary: 'Verify OTP code and authenticate business user' })
  verifyOtp(@Body() dto: VerifyOtpDto, @Req() request: FastifyRequest) {
    return this.identity.verifyOtp(dto, {
      ...(request.ip === undefined ? {} : { ipAddress: request.ip }),
      ...(request.headers['user-agent'] === undefined ? {} : { userAgent: request.headers['user-agent'] }),
    });
  }

  @Public()
  @Post('refresh')
  @ApiOperation({ summary: 'Rotate an opaque refresh token and issue a new access token' })
  refresh(@Body() dto: RefreshDto) {
    return this.identity.refresh(dto);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000, blockDuration: 300_000 } })
  @Post('forgot-password')
  @ApiOperation({ summary: 'Request password reset OTP for account email' })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.identity.forgotPassword(dto);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000, blockDuration: 300_000 } })
  @Post('reset-password')
  @ApiOperation({ summary: 'Confirm OTP and reset account password' })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.identity.resetPassword(dto);
  }

  // ─── Authenticated account operations ───────────────────────────────────────

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the current authenticated user profile' })
  me(@CurrentPrincipal() principal: AuthPrincipal) {
    return this.identity.me(principal.userId, principal.businessId);
  }

  @Patch('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update the current user account (name, phone)' })
  updateMe(@CurrentPrincipal() principal: AuthPrincipal, @Body() dto: UpdateProfileDto) {
    return this.identity.updateProfile(principal.userId, dto);
  }

  @Post('me/photo')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload and save the authenticated owner account photo' })
  uploadPhoto(@CurrentPrincipal() principal: AuthPrincipal, @Body() dto: UploadProfilePhotoDto) {
    return this.identity.uploadProfilePhoto(principal.userId, dto.dataUrl);
  }

  @Post('change-password')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change password while authenticated (requires current password)' })
  changePassword(@CurrentPrincipal() principal: AuthPrincipal, @Body() dto: ChangePasswordDto) {
    return this.identity.changePassword(principal.userId, dto, principal.sessionId);
  }

  @Post('businesses')
  @ApiBearerAuth()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Add another business to the signed-in owner account' })
  addBusiness(@CurrentPrincipal() principal: AuthPrincipal, @Body() dto: AddBusinessDto, @Req() request: FastifyRequest) {
    if (principal.membershipRole !== 'OWNER') throw new ForbiddenException('Only the owner can add a business.');
    return this.identity.addBusiness(principal.userId, dto, request.ip);
  }

  @Post('switch-business')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Switch active business panel for the current authenticated session' })
  switchBusiness(
    @CurrentPrincipal() principal: AuthPrincipal,
    @Body() dto: SwitchBusinessDto,
    @Req() request: FastifyRequest,
  ) {
    return this.identity.switchBusiness(principal.userId, principal.sessionId, dto.businessId, {
      ...(request.ip === undefined ? {} : { ipAddress: request.ip }),
      ...(request.headers['user-agent'] === undefined ? {} : { userAgent: request.headers['user-agent'] }),
    });
  }

  @Delete('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Soft-delete the current user account and revoke all sessions' })
  deleteAccount(@CurrentPrincipal() principal: AuthPrincipal): Promise<{ deleted: true }> {
    return this.identity.deleteAccount(principal.userId);
  }

  // ─── Session management ──────────────────────────────────────────────────────

  @Get('sessions')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List the current user active device sessions' })
  listSessions(@CurrentPrincipal() principal: AuthPrincipal) {
    return this.identity.listSessions(principal.userId);
  }

  @Delete('sessions/:sessionId')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke one device session' })
  async revokeSession(
    @CurrentPrincipal() principal: AuthPrincipal,
    @Param('sessionId') sessionId: string,
  ): Promise<{ revoked: true }> {
    await this.identity.revokeSession(principal.userId, sessionId);
    return { revoked: true };
  }

  @Post('logout-everywhere')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke all device sessions for the current user' })
  async logoutEverywhere(@CurrentPrincipal() principal: AuthPrincipal): Promise<{ revokedSessions: number }> {
    return { revokedSessions: await this.identity.logoutEverywhere(principal.userId) };
  }
}
