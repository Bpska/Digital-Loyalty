"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductSwitchModule = void 0;
const common_1 = require("@nestjs/common");
const product_switch_controller_1 = require("./product-switch.controller");
const product_switch_service_1 = require("./product-switch.service");
let ProductSwitchModule = class ProductSwitchModule {
};
exports.ProductSwitchModule = ProductSwitchModule;
exports.ProductSwitchModule = ProductSwitchModule = __decorate([
    (0, common_1.Module)({
        controllers: [
            product_switch_controller_1.PublicProductSwitchController,
            product_switch_controller_1.PublicCategorySwitchController,
            product_switch_controller_1.BusinessAdminSwitchController,
            product_switch_controller_1.SuperAdminSwitchController,
        ],
        providers: [product_switch_service_1.ProductSwitchService],
        exports: [product_switch_service_1.ProductSwitchService],
    })
], ProductSwitchModule);
//# sourceMappingURL=product-switch.module.js.map