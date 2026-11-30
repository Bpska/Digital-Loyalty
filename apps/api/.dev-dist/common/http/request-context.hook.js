"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.attachRequestContext = attachRequestContext;
const uuid_1 = require("uuid");
async function attachRequestContext(request) {
    const requestIdHeader = request.headers['x-request-id'];
    const requestId = typeof requestIdHeader === 'string' && requestIdHeader.length <= 100
        ? requestIdHeader
        : (0, uuid_1.v7)();
    request.context = { requestId };
}
//# sourceMappingURL=request-context.hook.js.map