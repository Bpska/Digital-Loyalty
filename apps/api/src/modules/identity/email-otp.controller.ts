import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { FastifyRequest } from 'fastify';
import { Public } from '../../common/auth/public.decorator';
import { RequestEmailOtpDto, VerifyEmailOtpDto } from './dto/email-otp.dto';
import { EmailOtpService } from './email-otp.service';
import { IdentityService } from './identity.service';

@ApiTags('identity')
@Controller(['auth/email-otp', 'identity/email-otp'])
export class EmailOtpController {
  constructor(private readonly identity: IdentityService, private readonly emailOtp: EmailOtpService) {}

  @Public()
  @Get('status')
  status() {
    return { enabled: this.emailOtp.enabled };
  }

  @Public()
  @Throttle({ default: { limit: 12, ttl: 60_000, blockDuration: 60_000 } })
  @Post('request')
  request(@Body() dto: RequestEmailOtpDto, @Req() request: FastifyRequest) {
    return this.emailOtp.request(dto.email, dto.purpose, request.ip);
  }

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60_000, blockDuration: 60_000 } })
  @Post('verify')
  verify(@Body() dto: VerifyEmailOtpDto, @Req() request: FastifyRequest) {
    return this.identity.verifyEmailOtp(dto, {
      ipAddress: request.ip,
      ...(request.headers['user-agent'] === undefined ? {} : { userAgent: request.headers['user-agent'] }),
    });
  }
}
