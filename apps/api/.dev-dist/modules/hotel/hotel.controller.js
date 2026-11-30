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
exports.HotelController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const require_pack_decorator_1 = require("../../common/auth/require-pack.decorator");
const require_permission_decorator_1 = require("../../common/auth/require-permission.decorator");
const hotel_dto_1 = require("./dto/hotel.dto");
const hotel_service_1 = require("./hotel.service");
let HotelController = class HotelController {
    hotel;
    constructor(hotel) {
        this.hotel = hotel;
    }
    amenities(p) { return this.hotel.amenities(p.businessId); }
    list(p) { return this.hotel.list(p.businessId); }
    get(p, id) { return this.hotel.get(p.businessId, id); }
    create(p, key, dto) { return this.hotel.createProperty(p.businessId, p.userId, key, dto); }
    update(p, key, id, dto) { return this.hotel.updateProperty(p.businessId, p.userId, key, id, dto); }
    setAmenities(p, key, id, dto) { return this.hotel.setAmenities(p.businessId, p.userId, key, id, dto); }
    policy(p, key, id, dto) { return this.hotel.createPolicy(p.businessId, p.userId, key, id, dto); }
    roomType(p, key, id, dto) { return this.hotel.createRoomType(p.businessId || 'b0000000-0000-4000-8000-000000000001', p.userId, key, id, dto); }
    updateRoomType(p, key, id, dto) { return this.hotel.updateRoomType(p.businessId, p.userId, key, id, dto); }
    deleteRoomType(p, id) { return this.hotel.deleteRoomType(p.businessId, id); }
    room(p, key, id, dto) { return this.hotel.createRoom(p.businessId, p.userId, key, id, dto); }
    updateRoom(p, key, id, dto) { return this.hotel.updateRoom(p.businessId, p.userId, key, id, dto); }
    deleteRoom(p, id) { return this.hotel.deleteRoom(p.businessId, id); }
    ratePlan(p, key, id, dto) { return this.hotel.createRatePlan(p.businessId, p.userId, key, id, dto); }
    updateRatePlan(p, key, id, dto) { return this.hotel.updateRatePlan(p.businessId, p.userId, key, id, dto); }
};
exports.HotelController = HotelController;
__decorate([
    (0, common_1.Get)('amenities'),
    (0, require_pack_decorator_1.RequirePack)(),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], HotelController.prototype, "amenities", null);
__decorate([
    (0, common_1.Get)('properties'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], HotelController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('properties/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelController.prototype, "get", null);
__decorate([
    (0, common_1.Post)('properties'),
    (0, require_pack_decorator_1.RequirePack)(),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, hotel_dto_1.CreatePropertyDto]),
    __metadata("design:returntype", void 0)
], HotelController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)('properties/:id'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_dto_1.UpdatePropertyDto]),
    __metadata("design:returntype", void 0)
], HotelController.prototype, "update", null);
__decorate([
    (0, common_1.Post)('properties/:id/amenities'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_dto_1.SetAmenitiesDto]),
    __metadata("design:returntype", void 0)
], HotelController.prototype, "setAmenities", null);
__decorate([
    (0, common_1.Post)('properties/:id/policies'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_dto_1.CreatePolicyDto]),
    __metadata("design:returntype", void 0)
], HotelController.prototype, "policy", null);
__decorate([
    (0, common_1.Post)('properties/:id/room-types'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: false }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_dto_1.CreateRoomTypeDto]),
    __metadata("design:returntype", void 0)
], HotelController.prototype, "roomType", null);
__decorate([
    (0, common_1.Patch)('room-types/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_dto_1.UpdateRoomTypeDto]),
    __metadata("design:returntype", void 0)
], HotelController.prototype, "updateRoomType", null);
__decorate([
    (0, common_1.Delete)('room-types/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelController.prototype, "deleteRoomType", null);
__decorate([
    (0, common_1.Post)('properties/:id/rooms'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_dto_1.CreateRoomDto]),
    __metadata("design:returntype", void 0)
], HotelController.prototype, "room", null);
__decorate([
    (0, common_1.Patch)('rooms/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_dto_1.UpdateRoomDto]),
    __metadata("design:returntype", void 0)
], HotelController.prototype, "updateRoom", null);
__decorate([
    (0, common_1.Delete)('rooms/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelController.prototype, "deleteRoom", null);
__decorate([
    (0, common_1.Post)('properties/:id/rate-plans'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_dto_1.CreateRatePlanDto]),
    __metadata("design:returntype", void 0)
], HotelController.prototype, "ratePlan", null);
__decorate([
    (0, common_1.Patch)('rate-plans/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_dto_1.UpdateRatePlanDto]),
    __metadata("design:returntype", void 0)
], HotelController.prototype, "updateRatePlan", null);
exports.HotelController = HotelController = __decorate([
    (0, swagger_1.ApiTags)('business-hotel'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, require_pack_decorator_1.RequirePack)('HOTEL'),
    (0, common_1.Controller)('business/hotel'),
    __metadata("design:paramtypes", [hotel_service_1.HotelService])
], HotelController);
//# sourceMappingURL=hotel.controller.js.map