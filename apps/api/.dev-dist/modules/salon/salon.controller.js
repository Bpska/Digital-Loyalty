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
exports.SalonController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const public_decorator_1 = require("../../common/auth/public.decorator");
const salon_dto_1 = require("./salon.dto");
const salon_service_1 = require("./salon.service");
let SalonController = class SalonController {
    salonService;
    constructor(salonService) {
        this.salonService = salonService;
    }
    // ── SALON DIRECTORY (REGISTERED BUSINESSES IN DB) ──
    getSalonDirectory() {
        return this.salonService.listSalonDirectory();
    }
    // ── CUSTOMER & BUSINESS SERVICES CATALOG ──
    listCustomerServices(businessId) {
        return this.salonService.listServices(businessId, true);
    }
    listBusinessServices(businessId) {
        return this.salonService.listServices(businessId, false);
    }
    createService(dto) {
        return this.salonService.createService(dto);
    }
    clearAllSalonData(businessId) {
        return this.salonService.clearAllSalonData(businessId);
    }
    clearAllServices(businessId) {
        return this.salonService.clearAllServices(businessId);
    }
    deleteService(id) {
        return this.salonService.deleteService(id);
    }
    updateService(id, dto) {
        return this.salonService.updateService(id, dto);
    }
    toggleServiceStatus(id) {
        return this.salonService.toggleServiceStatus(id);
    }
    // ── STAFF MANAGEMENT ──
    listStaff(businessId) {
        return this.salonService.listStaff(businessId);
    }
    listCustomerStaff(businessId) {
        return this.salonService.listStaff(businessId);
    }
    createStaff(dto) {
        return this.salonService.createStaff(dto);
    }
    updateStaff(id, dto) {
        return this.salonService.updateStaff(id, dto);
    }
    deleteStaff(id) {
        return this.salonService.deleteStaff(id);
    }
    // ── ATTENDANCE & SALARY ──
    getAttendance(monthKey, businessId) {
        const key = monthKey || new Date().toISOString().slice(0, 7);
        return this.salonService.getStaffAttendance(businessId, key);
    }
    saveAttendance(dto) {
        return this.salonService.saveStaffAttendance(dto);
    }
    listSalaries(businessId, staffId) {
        return this.salonService.listSalaryPayments(businessId, staffId);
    }
    recordSalaryPayment(dto) {
        return this.salonService.recordSalaryPayment(dto);
    }
    // ── BOOKINGS ──
    createCustomerBooking(dto) {
        return this.salonService.createBooking(dto);
    }
    listCustomerBookings(phone, businessId) {
        return this.salonService.listBookings(businessId, phone);
    }
    async getCustomerBookingById(id) {
        const booking = await this.salonService.getBookingById(id);
        if (!booking) {
            throw new common_1.NotFoundException(`Booking #${id} not found`);
        }
        return booking;
    }
    listBusinessBookings(businessId) {
        return this.salonService.listBookings(businessId);
    }
    updateBookingStatus(id, dto) {
        return this.salonService.updateBookingStatus(id, dto.status);
    }
    // ── CUSTOMER NOTIFICATIONS & ACTIVE TRACKING ──
    listCustomerNotifications(phone) {
        return this.salonService.listCustomerNotifications(phone);
    }
    markCustomerNotificationRead(id) {
        return this.salonService.markNotificationRead(id);
    }
    listActiveCustomerBookings(phone) {
        return this.salonService.listActiveCustomerBookings(phone);
    }
    // ── PAYMENTS LEDGER ──
    listPayments(businessId) {
        return this.salonService.listPayments(businessId);
    }
    recordPayment(dto) {
        return this.salonService.recordPayment(dto);
    }
    // ── LOYALTY ──
    listLoyaltyMembers(businessId) {
        return this.salonService.listLoyaltyMembers(businessId);
    }
    createLoyaltyMember(dto) {
        return this.salonService.createLoyaltyMember(dto);
    }
    listLoyaltyCoupons(businessId) {
        return this.salonService.listLoyaltyCoupons(businessId);
    }
    createLoyaltyCoupon(dto) {
        return this.salonService.createLoyaltyCoupon(dto);
    }
};
exports.SalonController = SalonController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('customer/salon/directory'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "getSalonDirectory", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('customer/salon/services'),
    __param(0, (0, common_1.Query)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "listCustomerServices", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('business/salon/services'),
    __param(0, (0, common_1.Query)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "listBusinessServices", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('business/salon/services'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [salon_dto_1.CreateSalonServiceDto]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "createService", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Delete)('business/salon/all-data'),
    __param(0, (0, common_1.Query)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "clearAllSalonData", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Delete)('business/salon/services/all'),
    __param(0, (0, common_1.Query)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "clearAllServices", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Delete)('business/salon/services/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "deleteService", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Patch)('business/salon/services/:id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, salon_dto_1.UpdateSalonServiceDto]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "updateService", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Patch)('business/salon/services/:id/toggle'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "toggleServiceStatus", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('business/salon/staff'),
    __param(0, (0, common_1.Query)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "listStaff", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('customer/salon/staff'),
    __param(0, (0, common_1.Query)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "listCustomerStaff", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('business/salon/staff'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [salon_dto_1.CreateSalonStaffDto]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "createStaff", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Patch)('business/salon/staff/:id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, salon_dto_1.UpdateSalonStaffDto]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "updateStaff", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Delete)('business/salon/staff/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "deleteStaff", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('business/salon/attendance'),
    __param(0, (0, common_1.Query)('monthKey')),
    __param(1, (0, common_1.Query)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "getAttendance", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('business/salon/attendance'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [salon_dto_1.SaveSalonAttendanceDto]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "saveAttendance", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('business/salon/salaries'),
    __param(0, (0, common_1.Query)('businessId')),
    __param(1, (0, common_1.Query)('staffId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "listSalaries", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('business/salon/salaries'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [salon_dto_1.RecordSalonSalaryPaymentDto]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "recordSalaryPayment", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('customer/salon/bookings'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [salon_dto_1.CreateSalonBookingDto]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "createCustomerBooking", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('customer/salon/bookings'),
    __param(0, (0, common_1.Query)('phone')),
    __param(1, (0, common_1.Query)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "listCustomerBookings", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('customer/salon/bookings/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], SalonController.prototype, "getCustomerBookingById", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('business/salon/bookings'),
    __param(0, (0, common_1.Query)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "listBusinessBookings", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Patch)('business/salon/bookings/:id/status'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, salon_dto_1.UpdateSalonBookingStatusDto]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "updateBookingStatus", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('customer/salon/notifications'),
    __param(0, (0, common_1.Query)('phone')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "listCustomerNotifications", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Patch)('customer/salon/notifications/:id/read'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "markCustomerNotificationRead", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('customer/salon/bookings/active'),
    __param(0, (0, common_1.Query)('phone')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "listActiveCustomerBookings", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('business/salon/payments'),
    __param(0, (0, common_1.Query)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "listPayments", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('business/salon/payments'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [salon_dto_1.CreateSalonPaymentDto]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "recordPayment", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('business/salon/loyalty/members'),
    __param(0, (0, common_1.Query)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "listLoyaltyMembers", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('business/salon/loyalty/members'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [salon_dto_1.CreateSalonLoyaltyMemberDto]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "createLoyaltyMember", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('business/salon/loyalty/coupons'),
    __param(0, (0, common_1.Query)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "listLoyaltyCoupons", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('business/salon/loyalty/coupons'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [salon_dto_1.CreateSalonLoyaltyCouponDto]),
    __metadata("design:returntype", void 0)
], SalonController.prototype, "createLoyaltyCoupon", null);
exports.SalonController = SalonController = __decorate([
    (0, swagger_1.ApiTags)('salon'),
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [salon_service_1.SalonService])
], SalonController);
//# sourceMappingURL=salon.controller.js.map