import type { IndustryPack } from '@prisma/client';
export declare const REQUIRED_PACKS = "required-industry-packs";
export declare const RequirePack: (...packs: IndustryPack[]) => import("@nestjs/common").CustomDecorator<string>;
