import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { HotelAriService } from './hotel-ari.service';

@Injectable()
export class HotelAriGenerator implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(HotelAriGenerator.name);
  private timer?: NodeJS.Timeout;
  constructor(private readonly prisma: PrismaService, private readonly ari: HotelAriService) {}
  onApplicationBootstrap() { this.schedule(); }
  onModuleDestroy() { if (this.timer) clearTimeout(this.timer); }
  private schedule() {
    const now = new Date(); const next = new Date(now); next.setHours(2, 15, 0, 0); if (next <= now) next.setDate(next.getDate() + 1);
    this.timer = setTimeout(() => void this.run().finally(() => this.schedule()), next.valueOf() - now.valueOf()); this.timer.unref();
  }
  private async run() {
    const properties = await this.prisma.hotelProperty.findMany({ where: { status: { in: ['LIVE', 'PAUSED'] } }, select: { id: true, businessId: true } });
    for (const property of properties) await this.ari.generateForProperty(property.businessId, property.id).catch((error: unknown) => this.logger.error(`ARI generation failed for ${property.id}`, error instanceof Error ? error.stack : String(error)));
    this.logger.log(`ARI horizon generated for ${properties.length} properties`);
  }
}
