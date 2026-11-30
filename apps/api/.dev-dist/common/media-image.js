"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveMediaImage = saveMediaImage;
const common_1 = require("@nestjs/common");
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const node_crypto_1 = require("node:crypto");
async function saveMediaImage(value, folder) {
    const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=\r\n]+)$/.exec(value);
    if (!match)
        throw new common_1.BadRequestException('Choose a JPEG, PNG or WebP image');
    const bytes = Buffer.from(match[2], 'base64');
    if (!bytes.length || bytes.length > 5 * 1024 * 1024)
        throw new common_1.BadRequestException('Image must be under 5 MB');
    const kind = match[1];
    const valid = kind === 'jpeg' ? bytes[0] === 0xff && bytes[1] === 0xd8
        : kind === 'png' ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
            : bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
    if (!valid)
        throw new common_1.BadRequestException('Image contents do not match its file type');
    const directory = (0, node_path_1.join)(process.cwd(), 'uploads', folder);
    await (0, promises_1.mkdir)(directory, { recursive: true });
    const name = `${(0, node_crypto_1.randomUUID)()}.${kind === 'jpeg' ? 'jpg' : kind}`;
    await (0, promises_1.writeFile)((0, node_path_1.join)(directory, name), bytes);
    return `/uploads/${folder}/${name}`;
}
//# sourceMappingURL=media-image.js.map