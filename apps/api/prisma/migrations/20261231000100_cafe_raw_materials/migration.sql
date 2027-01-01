-- Raw materials (cafe ingredients) are stock items that never appear on a menu or bill.
ALTER TYPE "ItemKind" ADD VALUE IF NOT EXISTS 'RAW_MATERIAL';
