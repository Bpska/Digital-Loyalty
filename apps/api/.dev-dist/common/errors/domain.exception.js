"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DomainException = void 0;
const common_1 = require("@nestjs/common");
class DomainException extends common_1.HttpException {
    code;
    details;
    constructor(code, message, status, details) {
        super(message, status);
        this.code = code;
        this.details = details;
    }
}
exports.DomainException = DomainException;
//# sourceMappingURL=domain.exception.js.map