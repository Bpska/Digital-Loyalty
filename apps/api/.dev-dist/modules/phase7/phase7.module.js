"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Phase7Module = void 0;
const common_1 = require("@nestjs/common");
const sales_module_1 = require("../sales/sales.module");
const phase7_controller_1 = require("./phase7.controller");
const phase7_service_1 = require("./phase7.service");
let Phase7Module = class Phase7Module {
};
exports.Phase7Module = Phase7Module;
exports.Phase7Module = Phase7Module = __decorate([
    (0, common_1.Module)({ imports: [sales_module_1.SalesModule], controllers: [phase7_controller_1.Phase7Controller], providers: [phase7_service_1.Phase7Service] })
], Phase7Module);
//# sourceMappingURL=phase7.module.js.map