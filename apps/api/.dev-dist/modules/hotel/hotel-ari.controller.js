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
exports.HotelAriController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const require_pack_decorator_1 = require("../../common/auth/require-pack.decorator");
const require_permission_decorator_1 = require("../../common/auth/require-permission.decorator");
const hotel_ari_dto_1 = require("./dto/hotel-ari.dto");
const hotel_ari_service_1 = require("./hotel-ari.service");
let HotelAriController = class HotelAriController {
    ari;
    constructor(ari) {
        this.ari = ari;
    }
    calendar(p, propertyId, query) { return this.ari.calendar(p.businessId, propertyId, query); }
    generate(p, key, propertyId, dto) { return this.ari.generate(p.businessId, p.userId, key, propertyId, dto.days ?? 400); }
    bulk(p, key, propertyId, dto) { return this.ari.bulkUpdate(p.businessId, p.userId, key, propertyId, dto); }
    undo(p, key, propertyId) { return this.ari.undoLast(p.businessId, p.userId, key, propertyId); }
};
exports.HotelAriController = HotelAriController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('propertyId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, hotel_ari_dto_1.AriCalendarQueryDto]),
    __metadata("design:returntype", void 0)
], HotelAriController.prototype, "calendar", null);
__decorate([
    (0, common_1.Post)('generate'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('propertyId', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_ari_dto_1.GenerateAriDto]),
    __metadata("design:returntype", void 0)
], HotelAriController.prototype, "generate", null);
__decorate([
    (0, common_1.Post)('bulk'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('propertyId', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_ari_dto_1.BulkUpdateAriDto]),
    __metadata("design:returntype", void 0)
], HotelAriController.prototype, "bulk", null);
__decorate([
    (0, common_1.Post)('undo-last'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('propertyId', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], HotelAriController.prototype, "undo", null);
exports.HotelAriController = HotelAriController = __decorate([
    (0, swagger_1.ApiTags)('business-hotel-ari'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, require_pack_decorator_1.RequirePack)('HOTEL'),
    (0, common_1.Controller)('business/hotel/properties/:propertyId/ari'),
    __metadata("design:paramtypes", [hotel_ari_service_1.HotelAriService])
], HotelAriController);
//# sourceMappingURL=hotel-ari.controller.js.map