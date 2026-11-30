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
exports.HotelOperationsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const require_permission_decorator_1 = require("../../common/auth/require-permission.decorator");
const hotel_operations_dto_1 = require("./dto/hotel-operations.dto");
const hotel_operations_service_1 = require("./hotel-operations.service");
let HotelOperationsController = class HotelOperationsController {
    service;
    constructor(service) {
        this.service = service;
    }
    key(h) { return h; }
    dashboard(p, propertyId) { return this.service.dashboard(p.businessId, propertyId); }
    assign(p, key, id, dto) { return this.service.assignRooms(p.businessId, p.userId, this.key(key), id, dto); }
    checkin(p, key, id, dto) { return this.service.checkIn(p.businessId, p.userId, key, id, dto); }
    listFolios(p, propertyId) { return this.service.listFolios(p.businessId, propertyId); }
    folio(p, id) { return this.service.folio(p.businessId, id); }
    charge(p, key, id, dto) { return this.service.addCharge(p.businessId, p.userId, key, id, dto); }
    payment(p, key, id, dto) { return this.service.addPayment(p.businessId, p.userId, key, id, dto); }
    checkout(p, key, id) { return this.service.checkOut(p.businessId, p.userId, key, id); }
    tasks(p, propertyId) { return this.service.tasks(p.businessId, propertyId); }
    createTask(p, dto) { return this.service.createTask(p.businessId, p.userId, dto); }
    task(p, key, id, dto) { return this.service.updateTask(p.businessId, p.userId, key, id, dto); }
};
exports.HotelOperationsController = HotelOperationsController;
__decorate([
    (0, common_1.Get)('dashboard'),
    (0, require_permission_decorator_1.RequirePermission)('orders:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelOperationsController.prototype, "dashboard", null);
__decorate([
    (0, common_1.Post)('bookings/:id/assign-rooms'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_operations_dto_1.AssignHotelRoomsDto]),
    __metadata("design:returntype", void 0)
], HotelOperationsController.prototype, "assign", null);
__decorate([
    (0, common_1.Post)('bookings/:id/check-in'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_operations_dto_1.CheckInHotelDto]),
    __metadata("design:returntype", void 0)
], HotelOperationsController.prototype, "checkin", null);
__decorate([
    (0, common_1.Get)('folios'),
    (0, require_permission_decorator_1.RequirePermission)('billing:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelOperationsController.prototype, "listFolios", null);
__decorate([
    (0, common_1.Get)('bookings/:id/folio'),
    (0, require_permission_decorator_1.RequirePermission)('billing:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelOperationsController.prototype, "folio", null);
__decorate([
    (0, common_1.Post)('bookings/:id/folio/charges'),
    (0, require_permission_decorator_1.RequirePermission)('billing:create'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_operations_dto_1.AddFolioChargeDto]),
    __metadata("design:returntype", void 0)
], HotelOperationsController.prototype, "charge", null);
__decorate([
    (0, common_1.Post)('bookings/:id/folio/payments'),
    (0, require_permission_decorator_1.RequirePermission)('billing:create'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_operations_dto_1.AddFolioPaymentDto]),
    __metadata("design:returntype", void 0)
], HotelOperationsController.prototype, "payment", null);
__decorate([
    (0, common_1.Post)('bookings/:id/check-out'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], HotelOperationsController.prototype, "checkout", null);
__decorate([
    (0, common_1.Get)('housekeeping'),
    (0, require_permission_decorator_1.RequirePermission)('orders:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelOperationsController.prototype, "tasks", null);
__decorate([
    (0, common_1.Post)('housekeeping'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_operations_dto_1.CreateHousekeepingTaskDto]),
    __metadata("design:returntype", void 0)
], HotelOperationsController.prototype, "createTask", null);
__decorate([
    (0, common_1.Put)('housekeeping/:id'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_operations_dto_1.UpdateHousekeepingTaskDto]),
    __metadata("design:returntype", void 0)
], HotelOperationsController.prototype, "task", null);
exports.HotelOperationsController = HotelOperationsController = __decorate([
    (0, swagger_1.ApiTags)('business-hotel-operations'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('business/hotel/operations'),
    __metadata("design:paramtypes", [hotel_operations_service_1.HotelOperationsService])
], HotelOperationsController);
//# sourceMappingURL=hotel-operations.controller.js.map