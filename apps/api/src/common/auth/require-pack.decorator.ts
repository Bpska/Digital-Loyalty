import { SetMetadata } from '@nestjs/common';
import type { IndustryPack } from '@prisma/client';
export const REQUIRED_PACKS = 'required-industry-packs';
export const RequirePack = (...packs: IndustryPack[]) => SetMetadata(REQUIRED_PACKS, packs);
