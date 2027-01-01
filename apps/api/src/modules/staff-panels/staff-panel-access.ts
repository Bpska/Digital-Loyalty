import { effectiveStaffItems } from './staff-panel-actions';
import { staffPanelCatalog } from './staff-panel-catalog';
import { isHotelStayCategory } from '../setup/industry-pack';

export const staffPanelSchema = `CREATE TABLE IF NOT EXISTS business_staff_panels (
  id UUID PRIMARY KEY,
  membership_id UUID UNIQUE NOT NULL REFERENCES memberships(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  panel_name VARCHAR(120) NOT NULL,
  role_tag VARCHAR(50) NOT NULL,
  allowed_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`;

export function panelSections(category: string) {
  const key = /SALON|SPA|BEAUTY|PARLOUR/i.test(category) ? 'SALON' : isHotelStayCategory(category) ? 'HOTEL' : 'CAFE';
  return staffPanelCatalog[key];
}

export function normalizeStaffItems(items: string[], category: string): string[] {
  const aliases: Record<string, string> = isHotelStayCategory(category)
    ? { 'hotel-frontdesk-checkin': 'hotel-frontdesk-bookings', 'hotel-frontdesk-guests': 'hotel-frontdesk-bookings', 'hotel-frontdesk-revenue-reports': 'hotel-frontdesk-revenue-dash', 'hotel-staff': 'hotel-staff-all', 'hotel-manage-staff': 'hotel-staff-all' }
    : { 'settings-staff': 'cafe-staff-all', 'billing-bill': 'billing-items' };
  return [...new Set(items.map(id => aliases[id] || id))];
}

export async function getStaffPanelAccess(db: any, userId: string, businessId?: string) {
  if (!businessId) return null;
  const rows = await db.$queryRawUnsafe(`SELECT p.id, p.panel_name AS "panelName", p.role_tag AS "roleTag", p.allowed_items AS "allowedItems", m.user_id AS "userId", b.category
    FROM business_staff_panels p JOIN memberships m ON m.id=p.membership_id JOIN businesses b ON b.id=p.business_id
    WHERE m.user_id=$1::uuid AND p.business_id=$2::uuid AND m.role='STAFF' AND m.is_active=true AND m.deleted_at IS NULL`, userId, businessId);
  const panel = rows[0];
  if (!panel) return null;
  const sections = panelSections(panel.category || 'SALON');
  const allowedItems: string[] = effectiveStaffItems(panel.roleTag, normalizeStaffItems(Array.isArray(panel.allowedItems) ? panel.allowedItems : [], panel.category || 'SALON'));
  const navigation = sections.map(group => ({ id: group.id, label: group.label, items: group.items.filter(item => allowedItems.includes(item.id)) })).filter(group => group.items.length);
  const routeCatalog = sections.flatMap(group => group.items.map(item => ({ id: item.id, path: item.path })));
  return { id: panel.id as string, panelName: panel.panelName as string, roleTag: panel.roleTag as string,
    businessId, allowedItems, allowedSections: navigation.map(group => group.id),
    allowedPaths: navigation.flatMap(group => group.items.map(item => item.path)), navigation, routeCatalog,
  };
}

export type StaffPanelAccess = NonNullable<Awaited<ReturnType<typeof getStaffPanelAccess>>>;
