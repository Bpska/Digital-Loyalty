import type { IndustryPack } from '@prisma/client';
/** Maps the free-text registration category to the industry pack that unlocks its modules. */
export declare function packForCategory(category: string | null | undefined): IndustryPack;
