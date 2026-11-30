import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
export declare class PackGuard implements CanActivate {
    private readonly reflector;
    private readonly db;
    constructor(reflector: Reflector, db: TenantPrismaService);
    canActivate(context: ExecutionContext): Promise<boolean>;
}
