"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequirePack = exports.REQUIRED_PACKS = void 0;
const common_1 = require("@nestjs/common");
exports.REQUIRED_PACKS = 'required-industry-packs';
const RequirePack = (...packs) => (0, common_1.SetMetadata)(exports.REQUIRED_PACKS, packs);
exports.RequirePack = RequirePack;
//# sourceMappingURL=require-pack.decorator.js.map