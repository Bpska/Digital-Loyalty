"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const config_1 = require("@nestjs/config");
const bootstrap_1 = require("./bootstrap");
async function bootstrap() {
    const app = await (0, bootstrap_1.createApplication)();
    const config = app.get((config_1.ConfigService));
    const port = Number(config.get('PORT', { infer: true }));
    await app.listen(port, '0.0.0.0');
}
void bootstrap();
//# sourceMappingURL=main.js.map