"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OptionalPrincipal = exports.CurrentPrincipal = void 0;
const common_1 = require("@nestjs/common");
exports.CurrentPrincipal = (0, common_1.createParamDecorator)((_data, context) => {
    const request = context.switchToHttp().getRequest();
    if (!request.context.principal)
        throw new Error('Authenticated principal is unavailable');
    return request.context.principal;
});
exports.OptionalPrincipal = (0, common_1.createParamDecorator)((_data, context) => {
    const request = context.switchToHttp().getRequest();
    return request.context?.principal;
});
//# sourceMappingURL=current-principal.decorator.js.map