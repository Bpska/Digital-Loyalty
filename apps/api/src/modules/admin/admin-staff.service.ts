import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { MembershipRole, Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import * as argon2 from "argon2";
import { PrismaService } from "../../database/prisma.service";
import { ROLE_PERMISSIONS } from "../../common/auth/permissions";
import {
  CreateStaffDto,
  StaffOptionsDto,
  StaffQueryDto,
  UpdateStaffDto,
} from "./admin-staff.dto";

const userFields = {
  id: true,
  name: true,
  email: true,
  phone: true,
  isActive: true,
  platformRole: true,
} as const;
const include = {
  user: { select: userFields },
  business: { select: { id: true, name: true, status: true } },
} as const;
const descriptions: Record<MembershipRole, string> = {
  OWNER: "Business ownership. Managed separately from staff assignments.",
  ADMIN: "Full business administration, settings, and operations.",
  MANAGER: "Operations, inventory, billing, and reports.",
  CASHIER: "Orders, checkout, billing discounts, and catalogue access.",
  KITCHEN: "Read and update orders.",
  STAFF: "Read orders, billing, and catalogue.",
};

@Injectable()
export class AdminStaffService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: StaffQueryDto) {
    const { page = 1, limit = 20 } = query;
    const search = query.search?.trim();
    const where: Prisma.MembershipWhereInput = {
      deletedAt: null,
      user: { deletedAt: null },
      business: { deletedAt: null },
      ...(query.businessId ? { businessId: query.businessId } : {}),
      ...(query.role ? { role: query.role } : {}),
      ...(query.status ? { isActive: query.status === "ACTIVE" } : {}),
      ...(search
        ? {
            OR: [
              { user: { name: { contains: search, mode: "insensitive" } } },
              { user: { email: { contains: search, mode: "insensitive" } } },
              { user: { phone: { contains: search, mode: "insensitive" } } },
              { business: { name: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {}),
    };
    const [items, total, active, businesses] = await Promise.all([
      this.prisma.membership.findMany({
        where,
        include,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.membership.count({ where }),
      this.prisma.membership.count({
        where: { AND: [where, { isActive: true }] },
      }),
      this.prisma.membership.groupBy({ by: ["businessId"], where }),
    ]);
    return {
      items,
      total,
      page,
      limit,
      summary: {
        assignments: total,
        active,
        inactive: total - active,
        businesses: businesses.length,
      },
      roles: this.roles(),
    };
  }

  roles() {
    return Object.values(MembershipRole).map((id) => ({
      id,
      name:
        id === "ADMIN"
          ? "Business admin"
          : id.charAt(0) + id.slice(1).toLowerCase(),
      description: descriptions[id],
      editable: id !== "OWNER",
      permissions: [...ROLE_PERMISSIONS[id]],
    }));
  }

  async options(dto: StaffOptionsDto) {
    const search = dto.search?.trim();
    const [businesses, users] = await Promise.all([
      this.prisma.business.findMany({
        where: {
          deletedAt: null,
          ...(dto.businessSearch
            ? { name: { contains: dto.businessSearch, mode: "insensitive" } }
            : {}),
        },
        select: { id: true, name: true, status: true },
        orderBy: { name: "asc" },
        take: 100,
      }),
      search && search.length >= 2
        ? this.prisma.user.findMany({
            where: {
              deletedAt: null,
              isActive: true,
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
                { phone: { contains: search, mode: "insensitive" } },
              ],
            },
            select: userFields,
            orderBy: { name: "asc" },
            take: 30,
          })
        : Promise.resolve([]),
    ]);
    return { businesses, users, roles: this.roles() };
  }

  async detail(id: string) {
    const membership = await this.prisma.membership.findFirst({
      where: {
        id,
        deletedAt: null,
        user: { deletedAt: null },
        business: { deletedAt: null },
      },
      include,
    });
    if (!membership) throw new NotFoundException("Staff assignment not found");
    const history = await this.prisma.auditLog.findMany({
      where: { entityType: "Membership", entityId: id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        actorId: true,
        action: true,
        before: true,
        after: true,
        createdAt: true,
      },
    });
    return {
      membership,
      permissions: [...ROLE_PERMISSIONS[membership.role]],
      history,
    };
  }

  async create(actorId: string, dto: CreateStaffDto) {
    // Hash outside the transaction. Existing accounts never have credentials overwritten.
    const passwordHash =
      dto.mode === "NEW"
        ? await argon2.hash(dto.password!, { type: argon2.argon2id })
        : null;
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const business = await tx.business.findFirst({
            where: { id: dto.businessId, deletedAt: null, status: "ACTIVE" },
          });
          if (!business)
            throw new BadRequestException(
              "Select an active business to add staff",
            );
          let user;
          if (dto.mode === "NEW") {
            const email = dto.email!.trim().toLowerCase();
            if (
              await tx.user.findUnique({
                where: { email },
                select: { id: true },
              })
            )
              throw new ConflictException(
                "This email already has an account. Choose Assign existing account.",
              );
            user = await tx.user.create({
              data: {
                id: randomUUID(),
                name: dto.name!.trim(),
                email,
                passwordHash,
                platformRole: "NONE",
                isActive: true,
              },
              select: userFields,
            });
          } else {
            user = await tx.user.findFirst({
              where: { id: dto.userId!, deletedAt: null, isActive: true },
              select: userFields,
            });
            if (!user)
              throw new BadRequestException("Select an active account");
          }
          const existing = await tx.membership.findUnique({
            where: {
              businessId_userId: {
                businessId: dto.businessId,
                userId: user.id,
              },
            },
          });
          if (existing && !existing.deletedAt)
            throw new ConflictException(
              "This account already belongs to this business. Edit its staff assignment instead.",
            );
          if (existing?.role === "OWNER")
            throw new ForbiddenException(
              "Business owner assignments cannot be replaced through staff management",
            );
          const data = { role: dto.role, isActive: true, deletedAt: null };
          const membership = existing
            ? await tx.membership.update({
                where: { id: existing.id },
                data,
                include,
              })
            : await tx.membership.create({
                data: {
                  id: randomUUID(),
                  businessId: dto.businessId,
                  userId: user.id,
                  ...data,
                },
                include,
              });
          await this.revokeSessions(tx, user.id);
          await this.audit(
            tx,
            actorId,
            membership,
            existing ? "ADMIN_STAFF_RESTORED" : "ADMIN_STAFF_CREATED",
            existing
              ? { role: existing.role, isActive: existing.isActive }
              : null,
            dto.reason,
            dto.mode === "NEW",
          );
          return membership;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      this.translateConflict(error);
    }
  }

  async update(actorId: string, id: string, dto: UpdateStaffDto) {
    if (dto.role === undefined && dto.isActive === undefined)
      throw new BadRequestException(
        "Choose a role or assignment status to change",
      );
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const current = await tx.membership.findFirst({
            where: {
              id,
              deletedAt: null,
              user: { deletedAt: null },
              business: { deletedAt: null },
            },
            include,
          });
          if (!current)
            throw new NotFoundException("Staff assignment not found");
          if (current.role === "OWNER")
            throw new ForbiddenException(
              "Business owners are protected. Use the business ownership workflow.",
            );
          if (
            dto.isActive === true &&
            (!current.user.isActive || current.business.status !== "ACTIVE")
          )
            throw new BadRequestException(
              "The account and business must be active before enabling staff access",
            );
          const role = dto.role ?? current.role,
            isActive = dto.isActive ?? current.isActive;
          if (role === current.role && isActive === current.isActive)
            return current;
          const membership = await tx.membership.update({
            where: { id },
            data: { role, isActive },
            include,
          });
          await this.revokeSessions(tx, membership.userId);
          await this.audit(
            tx,
            actorId,
            membership,
            "ADMIN_STAFF_UPDATED",
            { role: current.role, isActive: current.isActive },
            dto.reason,
          );
          return membership;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      this.translateConflict(error);
    }
  }

  private revokeSessions(tx: Prisma.TransactionClient, userId: string) {
    return tx.authSession.updateMany({
      where: { userId, revokedAt: null },
      data: {
        revokedAt: new Date(),
        revokeReason: "Business staff access changed",
      },
    });
  }
  private audit(
    tx: Prisma.TransactionClient,
    actorId: string,
    member: {
      id: string;
      businessId: string;
      userId: string;
      role: string;
      isActive: boolean;
    },
    action: string,
    before: { role: string; isActive: boolean } | null,
    reason: string,
    accountCreated = false,
  ) {
    return tx.auditLog.create({
      data: {
        id: randomUUID(),
        businessId: member.businessId,
        actorId,
        action,
        entityType: "Membership",
        entityId: member.id,
        ...(before ? { before } : {}),
        after: {
          userId: member.userId,
          role: member.role,
          isActive: member.isActive,
          reason: reason.trim(),
          accountCreated,
        },
        requestId: randomUUID(),
      },
    });
  }
  private translateConflict(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002")
        throw new ConflictException(
          "This account or business assignment already exists. Refresh and try again.",
        );
      if (error.code === "P2034")
        throw new ConflictException(
          "Staff access changed in another request. Refresh and retry.",
        );
    }
    throw error;
  }
}
