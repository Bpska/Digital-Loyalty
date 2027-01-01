import { HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { indiaDayKey } from './dashboard-date';

/**
 * "Sold out today" is stored as the India date it was pressed, so the item comes back by itself
 * the next morning. Long-term removal is the item's "Unavailable" status.
 */
export const isSoldOutToday = (menu: unknown, now = new Date()) => (menu as { soldOutOn?: unknown } | null | undefined)?.soldOutOn === indiaDayKey(now);

export function assertNotSoldOut(variant: { attributes?: Prisma.JsonValue; item: { name: string } }) {
  if (isSoldOutToday((variant.attributes as Record<string, unknown> | null | undefined)?.menu)) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, `${variant.item.name} is sold out today`, HttpStatus.CONFLICT);
  }
}
