import { Injectable } from '@nestjs/common';
import { MembershipRole, Prisma } from '@prisma/client';
import { roleHasPermission, type Permission } from '../../common/auth/permissions';
import type { AuthPrincipal } from '../../common/http/request-context';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { bestMatches, searchWords } from './search-match';

export interface SearchHit { type: string; title: string; subtitle: string; path: string; section: string }

// Each group is searched only if the signed-in person may open the screen it leads to:
// `screens` for a staff login panel, `permission` for a role.
const GROUPS: Record<string, { screens: string[]; permission: Permission; type: string }> = {
  items: { screens: ['inventory-add'], permission: 'catalogue:read', type: 'item' },
  categories: { screens: ['inventory-categories', 'inventory-add'], permission: 'catalogue:read', type: 'category' },
  tables: { screens: ['tables-floor'], permission: 'orders:read', type: 'table' },
  bills: { screens: ['billing-history'], permission: 'billing:read', type: 'table' },
  customers: { screens: ['customers-dir', 'customers-loyalty'], permission: 'billing:read', type: 'customer' },
  materials: { screens: ['stock-manage'], permission: 'inventory:adjust', type: 'stock' },
  vendors: { screens: ['stock-manage'], permission: 'inventory:adjust', type: 'stock' },
  staff: { screens: ['cafe-staff-all', 'salon-staff-all'], permission: 'reports:view', type: 'staff' },
  coupons: { screens: ['loyalty-coupons'], permission: 'settings:manage', type: 'offer' },
};

// Lists that stay small for one cafe are read whole and matched here, which allows typing slips.
const SMALL_LIST = 2000;

const rupees = (value: unknown) => `₹${Number(value ?? 0).toLocaleString('en-IN')}`;

@Injectable()
export class SearchService {
  constructor(private readonly db: TenantPrismaService) {}

  private allowed(p: AuthPrincipal, name: string) {
    const group = GROUPS[name]!;
    if (p.staffPanel) return group.screens.some((screen) => p.staffPanel!.allowedItems.includes(screen));
    return Boolean(p.membershipRole) && roleHasPermission(p.membershipRole as MembershipRole, group.permission);
  }

  async search(p: AuthPrincipal, query = '', type?: string): Promise<SearchHit[]> {
    const q = query.trim().slice(0, 60);
    // Without a filter tab, wait for two characters; with one, an empty box lists the latest.
    if (!type && q.length < 2) return [];
    const businessId = p.businessId!;
    const words = searchWords(q).slice(0, 5);
    const limit = type ? 30 : 6;
    const wanted = (name: string) => (!type || GROUPS[name]!.type === type) && this.allowed(p, name);

    return this.db.forTenant(businessId, async (tx) => {
      const hits: SearchHit[] = [];
      const add = (name: string, section: string, title: string, subtitle: string, path: string) =>
        hits.push({ type: GROUPS[name]!.type, section, title, subtitle, path });

      if (wanted('items') || wanted('materials')) {
        const items = await tx.item.findMany({
          where: { businessId, isActive: true },
          select: { name: true, kind: true, categoryId: true, category: { select: { name: true } } },
          orderBy: { name: 'asc' }, take: SMALL_LIST,
        });
        if (wanted('items')) {
          for (const item of bestMatches(items.filter((row) => row.kind !== 'RAW_MATERIAL'), q, (row) => `${row.name} ${row.category?.name ?? ''}`, limit)) {
            add('items', 'Menu Items', item.name, `Menu item${item.category ? ` · ${item.category.name}` : ''}`, item.categoryId ? `/inventory/items?categoryId=${item.categoryId}` : '/inventory/items');
          }
        }
        if (wanted('materials')) {
          for (const material of bestMatches(items.filter((row) => row.kind === 'RAW_MATERIAL'), q, (row) => row.name, limit)) {
            add('materials', 'Stock', material.name, 'Ingredient · Stock in Hand', '/restaurant/stock/items');
          }
        }
      }

      if (wanted('categories')) {
        const rows = await tx.itemCategory.findMany({ where: { businessId }, select: { id: true, name: true, isActive: true }, orderBy: { name: 'asc' }, take: SMALL_LIST });
        for (const row of bestMatches(rows, q, (entry) => entry.name, limit)) add('categories', 'Categories', row.name, `Menu category · ${row.isActive ? 'Active' : 'Hidden'}`, `/inventory/items?categoryId=${row.id}`);
      }

      if (wanted('tables')) {
        const rows = await tx.diningTable.findMany({ where: { businessId, isActive: true }, select: { code: true, name: true, status: true, capacity: true }, orderBy: { code: 'asc' }, take: SMALL_LIST });
        for (const row of bestMatches(rows, q, (entry) => `${entry.name} table ${entry.code}`, limit)) add('tables', 'Tables', row.name, `Table ${row.code} · ${row.capacity} seats · ${row.status}`, '/restaurant/tables');
      }

      if (wanted('vendors')) {
        const rows = await tx.supplier.findMany({ where: { businessId, isActive: true }, select: { name: true, phone: true }, orderBy: { name: 'asc' }, take: SMALL_LIST });
        for (const row of bestMatches(rows, q, (entry) => `${entry.name} ${entry.phone ?? ''}`, limit)) add('vendors', 'Vendors', row.name, `Vendor${row.phone ? ` · ${row.phone}` : ''}`, '/restaurant/stock/vendors');
      }

      if (wanted('staff')) {
        const rows = await tx.$queryRaw<{ name: string; role: string | null; phone: string | null }[]>(Prisma.sql`SELECT name, role, phone FROM salon_staff WHERE business_id = ${businessId} AND status <> 'REMOVED' ORDER BY name LIMIT ${SMALL_LIST}`);
        for (const row of bestMatches(rows, q, (entry) => `${entry.name} ${entry.role ?? ''} ${entry.phone ?? ''}`, limit)) add('staff', 'Staff', row.name, `Staff · ${row.role ?? ''}${row.phone ? ` · ${row.phone}` : ''}`, `/restaurant/staff?q=${encodeURIComponent(row.name)}`);
      }

      if (wanted('coupons')) {
        const program = await tx.loyaltyProgram.findFirst({ where: { businessId }, select: { config: true } });
        const coupons = ((program?.config as { coupons?: { code?: string; desc?: string }[] } | null)?.coupons ?? []).filter((coupon) => coupon.code);
        for (const coupon of bestMatches(coupons, q, (entry) => `${entry.code} ${entry.desc ?? ''}`, limit)) add('coupons', 'Offers', coupon.code!, `Coupon${coupon.desc ? ` · ${coupon.desc}` : ''}`, '/loyalty/coupons');
      }

      // Customers and bills keep growing, so the database does the filtering and returns only a few.
      const needle = words.join(' ');
      if (wanted('customers')) {
        const everyWord = words.map((word) => Prisma.sql`AND (u.name ILIKE ${`%${word}%`} OR u.phone ILIKE ${`%${word}%`} OR u.email ILIKE ${`%${word}%`})`);
        const rows = await tx.$queryRaw<{ name: string | null; phone: string | null }[]>(Prisma.sql`
          WITH mine AS (
            -- Start from this business's own customers, not from every account on the platform.
            SELECT customer_id AS id FROM sales_documents WHERE business_id = ${businessId}::uuid AND customer_id IS NOT NULL
            UNION SELECT customer_id FROM loyalty_wallets WHERE business_id = ${businessId}::uuid)
          SELECT u.name, u.phone FROM mine JOIN users u ON u.id = mine.id
           WHERE TRUE ${everyWord.length ? Prisma.join(everyWord, ' ') : Prisma.empty}
           ORDER BY u.name LIMIT ${limit}`);
        for (const row of rows) {
          const title = row.name || row.phone || 'Customer';
          add('customers', 'Customers', title, `Customer${row.phone ? ` · ${row.phone}` : ''}`, `/customers?q=${encodeURIComponent(row.phone || title)}`);
        }
      }

      if (wanted('bills')) {
        // The typed text may be a bill number, a table, a customer's name or mobile.
        const everyWord = words.map((word) => Prisma.sql`AND (d.doc_no ILIKE ${`%${word}%`} OR t.name ILIKE ${`%${word}%`} OR u.name ILIKE ${`%${word}%`} OR u.phone ILIKE ${`%${word}%`})`);
        const whole = needle ? Prisma.sql`AND (d.doc_no ILIKE ${`%${q}%`} OR (TRUE ${Prisma.join(everyWord, ' ')}))` : Prisma.empty;
        const rows = await tx.$queryRaw<{ docNo: string | null; grandTotal: Prisma.Decimal; createdAt: Date; tableName: string | null; customer: string | null }[]>(Prisma.sql`
          SELECT d.doc_no AS "docNo", d.grand_total AS "grandTotal", d.created_at AS "createdAt", t.name AS "tableName", u.name AS customer
            FROM sales_documents d
            LEFT JOIN dining_tables t ON t.id = d.dining_table_id
            LEFT JOIN users u ON u.id = d.customer_id
           WHERE d.business_id = ${businessId}::uuid AND d.status IN ('PAID', 'FINALIZED') ${whole}
           ORDER BY d.created_at DESC LIMIT ${limit * 2}`);
        const seen = new Set<string>();
        for (const row of rows) {
          // A table's separate orders are numbered …-1, -2; history shows them as one bill.
          const receipt = String(row.docNo ?? '').replace(/^(INV-\d{4}-[0-9A-F]{8}|\d{2}-\d{2}\/\d{6,})-\d+$/, '$1');
          if (!receipt || seen.has(receipt) || seen.size >= limit) continue;
          seen.add(receipt);
          const date = row.createdAt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
          add('bills', 'Bills', `${receipt} · ${row.customer || 'Walk-in Guest'}`, `Bill · ${rupees(row.grandTotal)} · ${row.tableName || 'Counter'} · ${date}`, `/pos/history?q=${encodeURIComponent(receipt)}`);
        }
      }

      return hits;
    });
  }
}
