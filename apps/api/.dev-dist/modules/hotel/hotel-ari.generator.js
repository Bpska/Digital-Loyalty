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
var HotelAriGenerator_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.HotelAriGenerator = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../database/prisma.service");
const hotel_ari_service_1 = require("./hotel-ari.service");
let HotelAriGenerator = HotelAriGenerator_1 = class HotelAriGenerator {
    prisma;
    ari;
    logger = new common_1.Logger(HotelAriGenerator_1.name);
    timer;
    constructor(prisma, ari) {
        this.prisma = prisma;
        this.ari = ari;
    }
    onApplicationBootstrap() { this.schedule(); }
    onModuleDestroy() { if (this.timer)
        clearTimeout(this.timer); }
    schedule() {
        const now = new Date();
        const next = new Date(now);
        next.setHours(2, 15, 0, 0);
        if (next <= now)
            next.setDate(next.getDate() + 1);
        this.timer = setTimeout(() => void this.run().finally(() => this.schedule()), next.valueOf() - now.valueOf());
        this.timer.unref();
    }
    async run() {
        const properties = await this.prisma.hotelProperty.findMany({ where: { status: { in: ['LIVE', 'PAUSED'] } }, select: { id: true, businessId: true } });
        for (const property of properties)
            await this.ari.generateForProperty(property.businessId, property.id).catch((error) => this.logger.error(`ARI generation failed for ${property.id}`, error instanceof Error ? error.stack : String(error)));
        this.logger.log(`ARI horizon generated for ${properties.length} properties`);
    }
};
exports.HotelAriGenerator = HotelAriGenerator;
exports.HotelAriGenerator = HotelAriGenerator = HotelAriGenerator_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService, hotel_ari_service_1.HotelAriService])
], HotelAriGenerator);
//# sourceMappingURL=hotel-ari.generator.js.map