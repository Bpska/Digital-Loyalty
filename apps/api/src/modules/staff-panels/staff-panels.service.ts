import { staffRolePresets } from './staff-role-presets';
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import * as argon2 from 'argon2';
import { PrismaService } from '../../database/prisma.service';
import type { AuthPrincipal } from '../../common/http/request-context';
import { getStaffPanelAccess, normalizeStaffItems, panelSections, staffPanelSchema } from './staff-panel-access';
import { SaveStaffPanelDto } from './staff-panels.dto';

@Injectable()
export class StaffPanelsService implements OnModuleInit {
  constructor(private readonly db: PrismaService) {}
  async onModuleInit() { await this.db.$executeRawUnsafe(staffPanelSchema); }

  private checkManager(p: AuthPrincipal) {
    if (!p.businessId || (!['OWNER', 'ADMIN'].includes(p.membershipRole || '') && !p.staffPanel?.allowedItems.includes('create-staff-panel'))) {
      throw new ForbiddenException('Staff panel management is not assigned to this account.');
    }
  }
  private checkDelegation(p: AuthPrincipal, items: string[], targetUserId?: string) {
    if (!p.staffPanel) return;
    if (targetUserId === p.userId) throw new ForbiddenException('You cannot change your own panel permissions.');
    if (items.some(id => !p.staffPanel!.allowedItems.includes(id))) throw new ForbiddenException('You can assign only features you have been granted.');
  }
  async options(p: AuthPrincipal) {
    this.checkManager(p);
    const business = await this.db.business.findUnique({ where: { id: p.businessId! }, select: { category: true } });
    const sections = panelSections(business?.category || 'SALON');
    return { ...staffRolePresets(business?.category || 'SALON'), sections: p.staffPanel ? sections.map(group => ({ ...group, items: group.items.filter(item => p.staffPanel!.allowedItems.includes(item.id)) })).filter(group => group.items.length) : sections };
  }
  async list(p: AuthPrincipal) {
    this.checkManager(p);
    const rows = await this.db.$queryRawUnsafe<any[]>(`SELECT p.id, p.panel_name AS "panelName", p.role_tag AS "roleTag", p.allowed_items AS "allowedItems", p.created_at AS "createdAt",
      m.user_id AS "userId", u.name AS "staffName", u.email, u.phone, m.is_active AS "isActive"
      FROM business_staff_panels p JOIN memberships m ON m.id=p.membership_id JOIN users u ON u.id=m.user_id
      WHERE p.business_id=$1::uuid AND m.deleted_at IS NULL ORDER BY p.created_at DESC`, p.businessId!);
    const business = await this.db.business.findUnique({ where: { id: p.businessId! }, select: { category: true } });
    return rows.map(row => ({ ...row, allowedItems: normalizeStaffItems(row.allowedItems || [], business?.category || 'SALON'), roleTag: row.roleTag === 'KITCHEN' ? 'CHEF' : row.roleTag }));
  }
  async save(p: AuthPrincipal, dto: SaveStaffPanelDto, id?: string) {
    this.checkManager(p);
    const options = await this.options(p);
    if (!Object.hasOwn(options.presets, dto.roleTag)) throw new BadRequestException('Choose a staff role for this business type.');
    const valid = new Set(options.sections.flatMap(group => group.items.map(item => item.id as string)));
    if (dto.allowedItems.some(item => !valid.has(item))) throw new BadRequestException('Choose features from this business panel.');
    if (!dto.panelName.trim() || !dto.staffName.trim()) throw new BadRequestException('Panel name and staff name are required.');
    if (!id && !dto.password) throw new BadRequestException('Set a password of at least 8 characters.');
    const email = dto.email.trim().toLowerCase();
    const passwordHash = dto.password ? await argon2.hash(dto.password) : undefined;
    this.checkDelegation(p, dto.allowedItems);
    try {
      await this.db.$transaction(async tx => {
        if (id) {
          const rows = await tx.$queryRawUnsafe<any[]>(`SELECT p.membership_id, m.user_id, p.allowed_items FROM business_staff_panels p JOIN memberships m ON m.id=p.membership_id WHERE p.id=$1::uuid AND p.business_id=$2::uuid AND m.deleted_at IS NULL FOR UPDATE`, id, p.businessId!);
          const current = rows[0];
          if (!current) throw new NotFoundException('Staff panel not found.');
          this.checkDelegation(p, normalizeStaffItems(current.allowed_items, (await tx.business.findUnique({ where: { id: p.businessId! }, select: { category: true } }))?.category || 'SALON'), current.user_id);
          await tx.user.update({ where: { id: current.user_id }, data: { name: dto.staffName.trim(), email, ...(dto.phone !== undefined ? { phone: dto.phone.trim() || null } : {}), ...(passwordHash ? { passwordHash } : {}) } });
          await tx.$executeRawUnsafe(`UPDATE business_staff_panels SET panel_name=$1, role_tag=$2, allowed_items=$3::jsonb, updated_at=NOW() WHERE id=$4::uuid AND business_id=$5::uuid`, dto.panelName.trim(), dto.roleTag, JSON.stringify(dto.allowedItems), id, p.businessId!);
          if (passwordHash) await tx.authSession.updateMany({ where: { userId: current.user_id, revokedAt: null }, data: { revokedAt: new Date(), revokeReason: 'STAFF_PASSWORD_CHANGED' } });
        } else {
          const user = await tx.user.create({ data: { id: randomUUID(), name: dto.staffName.trim(), email, passwordHash: passwordHash!, ...(dto.phone ? { phone: dto.phone.trim() } : {}) } });
          const membership = await tx.membership.create({ data: { id: randomUUID(), businessId: p.businessId!, userId: user.id, role: 'STAFF', isActive: true } });
          await tx.$executeRawUnsafe(`INSERT INTO business_staff_panels (id,membership_id,business_id,panel_name,role_tag,allowed_items) VALUES ($1::uuid,$2::uuid,$3::uuid,$4,$5,$6::jsonb)`, randomUUID(), membership.id, p.businessId!, dto.panelName.trim(), dto.roleTag, JSON.stringify(dto.allowedItems));
        }
      });
    } catch (error: any) {
      if (error?.code === 'P2002') throw new ConflictException('That email or phone number is already registered. Use a different staff login.');
      throw error;
    }
    return { saved: true };
  }
  async remove(p: AuthPrincipal, id: string) {
    this.checkManager(p);
    await this.db.$transaction(async tx => {
      const rows = await tx.$queryRawUnsafe<any[]>(`SELECT p.membership_id, m.user_id, p.allowed_items FROM business_staff_panels p JOIN memberships m ON m.id=p.membership_id WHERE p.id=$1::uuid AND p.business_id=$2::uuid AND m.deleted_at IS NULL FOR UPDATE`, id, p.businessId!);
      const current = rows[0];
      if (!current) throw new NotFoundException('Staff panel not found.');
      this.checkDelegation(p, normalizeStaffItems(current.allowed_items, (await tx.business.findUnique({ where: { id: p.businessId! }, select: { category: true } }))?.category || 'SALON'), current.user_id);
      await tx.membership.update({ where: { id: current.membership_id }, data: { isActive: false, deletedAt: new Date() } });
      await tx.authSession.updateMany({ where: { userId: current.user_id, revokedAt: null }, data: { revokedAt: new Date(), revokeReason: 'STAFF_PANEL_REMOVED' } });
      if (await tx.membership.count({ where: { userId: current.user_id, isActive: true, deletedAt: null } }) === 0) await tx.user.update({ where: { id: current.user_id }, data: { isActive: false } });
    });
    return { removed: true };
  }
  async current(p: AuthPrincipal) { return getStaffPanelAccess(this.db, p.userId, p.businessId); }
}
