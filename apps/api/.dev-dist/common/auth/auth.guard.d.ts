import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import type { Environment } from '../../config/environment';
import { PrismaService } from '../../database/prisma.service';
export declare class AuthGuard implements CanActivate {
    private readonly reflector;
    private readonly jwt;
    private readonly config;
    private readonly prisma;
    constructor(reflector: Reflector, jwt: JwtService, config: ConfigService<Environment, true>, prisma: PrismaService);
    canActivate(context: ExecutionContext): Promise<boolean>;
    private readBearerToken;
}
