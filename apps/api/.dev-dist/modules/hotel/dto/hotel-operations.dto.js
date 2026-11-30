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
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateHousekeepingTaskDto = exports.UpdateHousekeepingTaskDto = exports.AddFolioPaymentDto = exports.AddFolioChargeDto = exports.CheckInHotelDto = exports.AssignHotelRoomsDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class RoomAssignmentDto {
    bookingRoomId;
    roomId;
}
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], RoomAssignmentDto.prototype, "bookingRoomId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], RoomAssignmentDto.prototype, "roomId", void 0);
class AssignHotelRoomsDto {
    assignments;
    reason;
}
exports.AssignHotelRoomsDto = AssignHotelRoomsDto;
__decorate([
    (0, swagger_1.ApiProperty)({ type: [RoomAssignmentDto] }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => RoomAssignmentDto),
    __metadata("design:type", Array)
], AssignHotelRoomsDto.prototype, "assignments", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AssignHotelRoomsDto.prototype, "reason", void 0);
class CheckInHotelDto {
    identityVerified;
    guestNotes;
}
exports.CheckInHotelDto = CheckInHotelDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CheckInHotelDto.prototype, "identityVerified", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(0, 2000),
    __metadata("design:type", String)
], CheckInHotelDto.prototype, "guestNotes", void 0);
class AddFolioChargeDto {
    type;
    description;
    quantity;
    unitPrice;
    taxAmount;
}
exports.AddFolioChargeDto = AddFolioChargeDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: client_1.HotelFolioChargeType }),
    (0, class_validator_1.IsEnum)(client_1.HotelFolioChargeType),
    __metadata("design:type", String)
], AddFolioChargeDto.prototype, "type", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 240),
    __metadata("design:type", String)
], AddFolioChargeDto.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0.001),
    __metadata("design:type", Number)
], AddFolioChargeDto.prototype, "quantity", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], AddFolioChargeDto.prototype, "unitPrice", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], AddFolioChargeDto.prototype, "taxAmount", void 0);
class AddFolioPaymentDto {
    method;
    amount;
    reference;
}
exports.AddFolioPaymentDto = AddFolioPaymentDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: client_1.PaymentMethod }),
    (0, class_validator_1.IsEnum)(client_1.PaymentMethod),
    __metadata("design:type", String)
], AddFolioPaymentDto.prototype, "method", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0.01),
    __metadata("design:type", Number)
], AddFolioPaymentDto.prototype, "amount", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 160),
    __metadata("design:type", String)
], AddFolioPaymentDto.prototype, "reference", void 0);
class UpdateHousekeepingTaskDto {
    status;
    priority;
    notes;
}
exports.UpdateHousekeepingTaskDto = UpdateHousekeepingTaskDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: client_1.HotelHousekeepingTaskStatus }),
    (0, class_validator_1.IsEnum)(client_1.HotelHousekeepingTaskStatus),
    __metadata("design:type", String)
], UpdateHousekeepingTaskDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: client_1.HotelHousekeepingPriority }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(client_1.HotelHousekeepingPriority),
    __metadata("design:type", String)
], UpdateHousekeepingTaskDto.prototype, "priority", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(0, 1000),
    __metadata("design:type", String)
], UpdateHousekeepingTaskDto.prototype, "notes", void 0);
class CreateHousekeepingTaskDto {
    propertyId;
    roomId;
    bookingId;
    priority;
    taskType;
    notes;
    assignedTo;
}
exports.CreateHousekeepingTaskDto = CreateHousekeepingTaskDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateHousekeepingTaskDto.prototype, "propertyId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateHousekeepingTaskDto.prototype, "roomId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateHousekeepingTaskDto.prototype, "bookingId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: client_1.HotelHousekeepingPriority }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(client_1.HotelHousekeepingPriority),
    __metadata("design:type", String)
], CreateHousekeepingTaskDto.prototype, "priority", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 80),
    __metadata("design:type", String)
], CreateHousekeepingTaskDto.prototype, "taskType", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(0, 1000),
    __metadata("design:type", String)
], CreateHousekeepingTaskDto.prototype, "notes", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateHousekeepingTaskDto.prototype, "assignedTo", void 0);
//# sourceMappingURL=hotel-operations.dto.js.map