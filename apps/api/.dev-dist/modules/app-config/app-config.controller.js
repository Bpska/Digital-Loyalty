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
exports.AppConfigController = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const swagger_1 = require("@nestjs/swagger");
const public_decorator_1 = require("../../common/auth/public.decorator");
let AppConfigController = class AppConfigController {
    config;
    constructor(config) {
        this.config = config;
    }
    getConfig() {
        return {
            minimumSupportedVersion: {
                android: this.config.get('MIN_ANDROID_VERSION', { infer: true }),
                ios: this.config.get('MIN_IOS_VERSION', { infer: true }),
            },
        };
    }
};
exports.AppConfigController = AppConfigController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('config'),
    (0, swagger_1.ApiOperation)({ summary: 'Return minimum supported mobile versions' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AppConfigController.prototype, "getConfig", null);
exports.AppConfigController = AppConfigController = __decorate([
    (0, swagger_1.ApiTags)('app'),
    (0, common_1.Controller)('app'),
    __metadata("design:paramtypes", [config_1.ConfigService])
], AppConfigController);
//# sourceMappingURL=app-config.controller.js.map