import { OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { HotelAriService } from './hotel-ari.service';
export declare class HotelAriGenerator implements OnApplicationBootstrap, OnModuleDestroy {
    private readonly prisma;
    private readonly ari;
    private readonly logger;
    private timer?;
    constructor(prisma: PrismaService, ari: HotelAriService);
    onApplicationBootstrap(): void;
    onModuleDestroy(): void;
    private schedule;
    private run;
}
