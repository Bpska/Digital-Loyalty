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
exports.BranchesController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const require_permission_decorator_1 = require("../../common/auth/require-permission.decorator");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
const branches_service_1 = require("./branches.service");
const create_branch_dto_1 = require("./dto/create-branch.dto");
const update_branch_dto_1 = require("./dto/update-branch.dto");
class UploadBranchMediaDto {
    dataUrl;
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UploadBranchMediaDto.prototype, "dataUrl", void 0);
let BranchesController = class BranchesController {
    branches;
    constructor(branches) {
        this.branches = branches;
    }
    uploadMedia(principal, dto) {
        return this.branches.uploadMedia(this.business(principal), dto.dataUrl);
    }
    listCurrent(principal) {
        return this.branches.list(this.business(principal));
    }
    list(principal, businessId) {
        return this.branches.list(this.business(principal, businessId));
    }
    get(principal, branchId) {
        return this.branches.get(this.business(principal), branchId);
    }
    create(principal, dto) {
        return this.branches.create(this.business(principal), dto);
    }
    update(principal, branchId, dto) {
        return this.branches.update(this.business(principal), branchId, dto);
    }
    remove(principal, branchId) {
        return this.branches.remove(this.business(principal), branchId);
    }
    business(principal, requested) {
        if (!principal.businessId || (requested !== undefined && requested !== principal.businessId)) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.AUTH_FORBIDDEN, 'Authenticated business does not match requested business', common_1.HttpStatus.FORBIDDEN);
        }
        return principal.businessId;
    }
};
exports.BranchesController = BranchesController;
__decorate([
    (0, common_1.Post)('upload-media'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    (0, swagger_1.ApiOperation)({ summary: 'Upload an image or video data URL for branch profile/highlights' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, UploadBranchMediaDto]),
    __metadata("design:returntype", void 0)
], BranchesController.prototype, "uploadMedia", null);
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'List branches for the authenticated business' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], BranchesController.prototype, "listCurrent", null);
__decorate([
    (0, common_1.Get)('business/:businessId'),
    (0, swagger_1.ApiOperation)({ summary: 'List branches for the authenticated business' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], BranchesController.prototype, "list", null);
__decorate([
    (0, common_1.Get)(':branchId'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('branchId', new common_1.ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], BranchesController.prototype, "get", null);
__decorate([
    (0, common_1.Post)(),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, create_branch_dto_1.CreateBranchDto]),
    __metadata("design:returntype", void 0)
], BranchesController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)(':branchId'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('branchId', new common_1.ParseUUIDPipe())),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, update_branch_dto_1.UpdateBranchDto]),
    __metadata("design:returntype", void 0)
], BranchesController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':branchId'),
    (0, common_1.HttpCode)(204),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('branchId', new common_1.ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], BranchesController.prototype, "remove", null);
exports.BranchesController = BranchesController = __decorate([
    (0, swagger_1.ApiTags)('branches'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('branches'),
    __metadata("design:paramtypes", [branches_service_1.BranchesService])
], BranchesController);
//# sourceMappingURL=branches.controller.js.map