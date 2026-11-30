import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import * as argon2 from "argon2";
import { AdminStaffService } from "./admin-staff.service";
import {
  CreateStaffDto,
  StaffQueryDto,
  UpdateStaffDto,
} from "./admin-staff.dto";
import { AdminStaffController } from "./admin-staff.controller";
import { SuperAdminGuard } from "../../common/auth/super-admin.guard";
import { ROLE_PERMISSIONS } from "../../common/auth/permissions";

const businessId = "10000000-0000-4000-8000-000000000001";
const userId = "10000000-0000-4000-8000-000000000002";
const id = "10000000-0000-4000-8000-000000000003";
const actorId = "10000000-0000-4000-8000-000000000004";
const dto: CreateStaffDto = {
  mode: "EXISTING",
  businessId,
  userId,
  role: "STAFF",
  reason: "Assign new business staff",
};
function setup() {
  let membership: any = {
    id,
    businessId,
    userId,
    role: "STAFF",
    isActive: true,
    deletedAt: null,
    user: {
      id: userId,
      name: "Test Staff",
      email: "staff@example.test",
      isActive: true,
    },
    business: { id: businessId, name: "Test Business", status: "ACTIVE" },
  };
  const db: any = {
    business: {
      findFirst: jest
        .fn()
        .mockResolvedValue({ id: businessId, status: "ACTIVE" }),
    },
    user: {
      findFirst: jest.fn().mockImplementation(async () => membership.user),
      findUnique: jest.fn().mockResolvedValue(null),
      create: jest.fn(async ({ data }: any) => ({
        id: data.id,
        name: data.name,
        email: data.email,
        isActive: true,
        platformRole: data.platformRole,
      })),
      update: jest.fn(),
    },
    membership: {
      findFirst: jest.fn(async () => membership),
      findUnique: jest.fn().mockResolvedValue(null),
      create: jest.fn(async ({ data }: any) => {
        membership = { ...membership, ...data };
        return membership;
      }),
      update: jest.fn(async ({ data }: any) => {
        membership = { ...membership, ...data };
        return membership;
      }),
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      groupBy: jest.fn().mockResolvedValue([]),
    },
    authSession: { updateMany: jest.fn().mockResolvedValue({ count: 2 }) },
    auditLog: { create: jest.fn(), findMany: jest.fn().mockResolvedValue([]) },
  };
  db.$transaction = jest.fn(async (fn: any) => fn(db));
  return {
    db,
    service: new AdminStaffService(db),
    membership: () => membership,
    setMembership: (fields: any) => {
      membership = { ...membership, ...fields };
    },
  };
}

describe("Super admin staff management", () => {
  it("protects every staff route with the super administrator guard", () => {
    expect(Reflect.getMetadata("__guards__", AdminStaffController)).toContain(
      SuperAdminGuard,
    );
  });
  it("validates create-account credentials and rejects assigning owner privileges", async () => {
    const errors = await validate(
      plainToInstance(CreateStaffDto, {
        mode: "NEW",
        businessId,
        role: "OWNER",
        name: "S",
        email: "bad",
        password: "short",
        reason: "  ",
      }),
    );
    expect(errors.map((e) => e.property)).toEqual(
      expect.arrayContaining(["role", "name", "email", "password", "reason"]),
    );
    expect(await validate(plainToInstance(CreateStaffDto, dto))).toEqual([]);
  });
  it("validates pagination and optional status without trusting arbitrary roles", async () => {
    const query = plainToInstance(StaffQueryDto, {
      page: "2",
      limit: "20",
      role: "MANAGER",
    });
    expect(await validate(query)).toEqual([]);
    expect(query.page).toBe(2);
    expect(
      (
        await validate(
          plainToInstance(StaffQueryDto, {
            limit: "1000",
            role: "SUPER_ADMIN",
          }),
        )
      ).length,
    ).toBeGreaterThan(0);
    expect(
      (
        await validate(
          plainToInstance(UpdateStaffDto, {
            role: "OWNER",
            reason: "Owner transfer",
          }),
        )
      ).length,
    ).toBeGreaterThan(0);
  });
  it("reports the actual enforced business role permissions", () => {
    const { service } = setup();
    const roles = service.roles();
    expect(roles.find((r) => r.id === "OWNER")?.editable).toBe(false);
    expect(roles.find((r) => r.id === "CASHIER")?.permissions).toEqual([
      ...ROLE_PERMISSIONS.CASHIER,
    ]);
    expect(roles.find((r) => r.id === "CASHIER")?.permissions).not.toContain(
      "settings:manage",
    );
  });
  it("assigns an existing account without overwriting its password or global role", async () => {
    const { service, db } = setup();
    await service.create(actorId, dto);
    expect(db.user.create).not.toHaveBeenCalled();
    expect(db.user.update).not.toHaveBeenCalled();
    expect(db.membership.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ businessId, userId, role: "STAFF" }),
      }),
    );
    expect(db.authSession.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId, revokedAt: null } }),
    );
    expect(db.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId,
          entityType: "Membership",
          action: "ADMIN_STAFF_CREATED",
        }),
      }),
    );
  });
  it("hashes a new account password and excludes credentials from responses and audit", async () => {
    const { service, db } = setup();
    const password = "Staff-password123!";
    const created = await service.create(actorId, {
      mode: "NEW",
      businessId,
      role: "CASHIER",
      name: "New Staff",
      email: "NEW@example.test",
      password,
      reason: "Hire a new cashier",
    });
    const input = db.user.create.mock.calls[0][0];
    expect(await argon2.verify(input.data.passwordHash, password)).toBe(true);
    expect(input.data.platformRole).toBe("NONE");
    expect(input.data.email).toBe("new@example.test");
    expect(JSON.stringify(created)).not.toContain(password);
    expect(input.select.passwordHash).toBeUndefined();
    expect(JSON.stringify(db.auditLog.create.mock.calls)).not.toContain(
      password,
    );
    expect(JSON.stringify(db.auditLog.create.mock.calls)).not.toContain(
      "passwordHash",
    );
  });
  it("rejects duplicate accounts instead of replacing their existing credentials", async () => {
    const { service, db } = setup();
    db.user.findUnique.mockResolvedValue({ id: userId });
    await expect(
      service.create(actorId, {
        mode: "NEW",
        businessId,
        role: "STAFF",
        name: "Name",
        email: "staff@example.test",
        password: "Staff-password123!",
        reason: "Hire a new staff member",
      }),
    ).rejects.toThrow("already has an account");
    expect(db.user.create).not.toHaveBeenCalled();
    expect(db.user.update).not.toHaveBeenCalled();
  });
  it("rejects duplicate memberships and protected deleted owner assignments", async () => {
    const s = setup();
    s.db.membership.findUnique.mockResolvedValue(s.membership());
    await expect(s.service.create(actorId, dto)).rejects.toThrow(
      "already belongs",
    );
    s.db.membership.findUnique.mockResolvedValue({
      ...s.membership(),
      role: "OWNER",
      deletedAt: new Date(),
    });
    await expect(s.service.create(actorId, dto)).rejects.toThrow("owner");
    expect(s.db.membership.update).not.toHaveBeenCalled();
  });
  it("restores a deleted staff membership through an audited operation", async () => {
    const s = setup();
    s.db.membership.findUnique.mockResolvedValue({
      ...s.membership(),
      deletedAt: new Date(),
    });
    await s.service.create(actorId, dto);
    expect(s.db.membership.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id },
        data: { role: "STAFF", isActive: true, deletedAt: null },
      }),
    );
    expect(s.db.auditLog.create.mock.calls[0][0].data.action).toBe(
      "ADMIN_STAFF_RESTORED",
    );
  });
  it("rejects staff assignment to an inactive or missing business", async () => {
    const s = setup();
    s.db.business.findFirst.mockResolvedValue(null);
    await expect(s.service.create(actorId, dto)).rejects.toThrow(
      "active business",
    );
    expect(s.db.membership.create).not.toHaveBeenCalled();
  });
  it("blocks changes to owner memberships", async () => {
    const s = setup();
    s.setMembership({ role: "OWNER" });
    await expect(
      s.service.update(actorId, id, {
        isActive: false,
        reason: "Disable staff access",
      }),
    ).rejects.toThrow("owners are protected");
    expect(s.db.membership.update).not.toHaveBeenCalled();
  });
  it("updates only the selected assignment and revokes sessions immediately", async () => {
    const s = setup();
    await s.service.update(actorId, id, {
      role: "MANAGER",
      isActive: false,
      reason: "Transfer responsibilities",
    });
    expect(s.db.membership.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id },
        data: { role: "MANAGER", isActive: false },
      }),
    );
    expect(s.db.user.update).not.toHaveBeenCalled();
    expect(s.db.authSession.updateMany).toHaveBeenCalledTimes(1);
    expect(s.db.auditLog.create.mock.calls[0][0].data.after.reason).toBe(
      "Transfer responsibilities",
    );
  });
  it("does not enable access for an inactive account or business", async () => {
    const s = setup();
    s.setMembership({ user: { ...s.membership().user, isActive: false } });
    await expect(
      s.service.update(actorId, id, {
        isActive: true,
        reason: "Enable staff access",
      }),
    ).rejects.toThrow("account and business");
    s.setMembership({
      user: { ...s.membership().user, isActive: true },
      business: { ...s.membership().business, status: "SUSPENDED" },
    });
    await expect(
      s.service.update(actorId, id, {
        isActive: true,
        reason: "Enable staff access",
      }),
    ).rejects.toThrow("account and business");
    expect(s.db.membership.update).not.toHaveBeenCalled();
  });
  it("does not revoke sessions for a no-op update", async () => {
    const s = setup();
    await s.service.update(actorId, id, {
      role: "STAFF",
      isActive: true,
      reason: "Review access policy",
    });
    expect(s.db.authSession.updateMany).not.toHaveBeenCalled();
    expect(s.db.auditLog.create).not.toHaveBeenCalled();
  });
  it("keeps business, role, status, and search filters in the paginated query", async () => {
    const s = setup();
    await s.service.list({
      page: 2,
      limit: 20,
      businessId,
      role: "CASHIER",
      status: "INACTIVE",
      search: "Coffee",
    });
    expect(s.db.membership.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 20,
        take: 20,
        where: expect.objectContaining({
          businessId,
          role: "CASHIER",
          isActive: false,
          OR: expect.any(Array),
        }),
      }),
    );
  });
});
