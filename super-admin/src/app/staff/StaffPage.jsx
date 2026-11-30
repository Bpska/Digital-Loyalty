import React, { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  UserCog,
  UserPlus,
  Users,
  Building2,
  Search,
  RefreshCw,
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
} from "lucide-react";
import { adminService } from "../../services/adminService";
import { apiError } from "../../lib/api";
import { formatDate } from "../../lib/utils";
import { Button } from "../../components/ui/Button";
import { Input, Select } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";

const blank = {
  mode: "EXISTING",
  businessId: "",
  userId: "",
  role: "STAFF",
  name: "",
  email: "",
  password: "",
  reason: "",
};
const label = (value) =>
  value === "ADMIN"
    ? "Business admin"
    : value.charAt(0) + value.slice(1).toLowerCase();
function RolePermissions({ role }) {
  return role ? (
    <div className="staff-role-preview">
      <div className="flex items-center gap-2">
        <ShieldCheck size={17} />
        <strong>{role.name}</strong>
      </div>
      <p>{role.description}</p>
      <details>
        <summary>View {role.permissions.length} enforced permissions</summary>
        <div className="staff-permissions">
          {role.permissions.map((p) => (
            <span key={p}>{p.replaceAll(":", " · ").replaceAll("_", " ")}</span>
          ))}
        </div>
      </details>
    </div>
  ) : null;
}

export function StaffPage() {
  const [params] = useSearchParams();
  const initialBusiness = params.get("businessId") || "";
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [businessId, setBusinessId] = useState(initialBusiness);
  const [businessSearch, setBusinessSearch] = useState("");
  const [optionsVersion, setOptionsVersion] = useState(0);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [options, setOptions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [add, setAdd] = useState(false);
  const [form, setForm] = useState(blank);
  const [accountSearch, setAccountSearch] = useState("");
  const [accountOptions, setAccountOptions] = useState([]);
  const [accountLoading, setAccountLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [edit, setEdit] = useState({
    role: "STAFF",
    isActive: true,
    reason: "",
  });
  const [detailError, setDetailError] = useState("");
  const request = useRef(0),
    detailRequest = useRef(0);

  useEffect(() => {
    setBusinessId(initialBusiness);
    setPage(1);
  }, [initialBusiness]);
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search), 300);
    return () => clearTimeout(timer);
  }, [search]);
  async function load() {
    const id = ++request.current;
    setLoading(true);
    setError("");
    try {
      const result = await adminService.getStaff({
        page,
        limit: 20,
        search: query,
        ...(role ? { role } : {}),
        ...(status ? { status } : {}),
        ...(businessId ? { businessId } : {}),
      });
      if (id === request.current) setData(result);
    } catch (e) {
      if (id === request.current) setError(apiError(e));
    } finally {
      if (id === request.current) setLoading(false);
    }
  }
  useEffect(() => {
    load();
    return () => {
      request.current++;
    };
  }, [page, query, role, status, businessId]);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      adminService
        .getStaffOptions({ businessSearch })
        .then((result) => {
          if (active) setOptions(result);
        })
        .catch((e) => {
          if (active) setError(apiError(e));
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [businessSearch, optionsVersion]);
  useEffect(() => {
    if (!add || form.mode !== "EXISTING" || accountSearch.trim().length < 2) {
      setAccountOptions([]);
      setAccountLoading(false);
      return;
    }
    let active = true;
    setAccountLoading(true);
    const timer = setTimeout(() => {
      adminService
        .getStaffOptions({ search: accountSearch })
        .then((result) => {
          if (active) {
            setAccountOptions(result.users);
            setFormError("");
          }
        })
        .catch((e) => {
          if (active) setFormError(apiError(e));
        })
        .finally(() => {
          if (active) setAccountLoading(false);
        });
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [add, form.mode, accountSearch]);

  function closeAdd() {
    if (saving) return;
    setAdd(false);
    setForm(blank);
    setAccountSearch("");
    setShowPassword(false);
  }
  function reload() {
    setOptionsVersion((v) => v + 1);
    load();
  }
  async function create(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    const payload = {
      mode: form.mode,
      businessId: form.businessId,
      role: form.role,
      reason: form.reason.trim(),
      ...(form.mode === "NEW"
        ? {
            name: form.name.trim(),
            email: form.email.trim().toLowerCase(),
            password: form.password,
          }
        : { userId: form.userId }),
    };
    try {
      await adminService.createStaff(payload);
      setAdd(false);
      setForm(blank);
      setAccountSearch("");
      setShowPassword(false);
      setNotice(
        form.mode === "NEW"
          ? "Staff account created and assigned to the business."
          : "Staff assignment added. Existing sessions were revoked; the member can sign in again.",
      );
      await load();
    } catch (e) {
      setFormError(apiError(e));
    } finally {
      setSaving(false);
    }
  }
  async function open(member) {
    const id = ++detailRequest.current;
    setSelected(member);
    setDetail(null);
    setDetailError("");
    setEdit({ role: member.role, isActive: member.isActive, reason: "" });
    try {
      const result = await adminService.getStaffMember(member.id);
      if (id === detailRequest.current) {
        setDetail(result);
        setEdit({
          role: result.membership.role,
          isActive: result.membership.isActive,
          reason: "",
        });
      }
    } catch (e) {
      if (id === detailRequest.current) setDetailError(apiError(e));
    }
  }
  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setDetailError("");
    try {
      await adminService.updateStaff(selected.id, edit);
      setSelected(null);
      setNotice(
        "Staff access updated and existing sessions revoked. Other business assignments are unchanged.",
      );
      await load();
    } catch (e) {
      setDetailError(apiError(e));
    } finally {
      setSaving(false);
    }
  }
  const roles = data?.roles || options?.roles || [];
  const selectedRole = roles.find((r) => r.id === form.role);
  const member = detail?.membership;
  const pages = Math.max(1, Math.ceil((data?.total || 0) / 20));
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="eyebrow">HEYLANE WORKSPACE</span>
          <h1>
            Staff management<span className="title-dot">.</span>
          </h1>
          <p>
            Manage staff accounts, business roles, and access across HeyLane.
          </p>
        </div>
        <div className="heading-actions">
          <Button
            variant="secondary"
            icon={RefreshCw}
            disabled={loading}
            onClick={reload}
          >
            Refresh
          </Button>
          <Button
            icon={UserPlus}
            onClick={() => {
              setForm({ ...blank, businessId });
              setFormError("");
              setAccountSearch("");
              setShowPassword(false);
              setAdd(true);
            }}
          >
            Add staff
          </Button>
        </div>
      </div>
      {notice && (
        <div className="master-success" role="status">
          {notice}
        </div>
      )}
      {error && (
        <div className="master-error" role="alert">
          {error} <button onClick={reload}>Retry</button>
        </div>
      )}
      <div className="metrics-grid">
        {[
          [
            "Staff assignments",
            data?.summary.assignments,
            "Across the selected businesses",
            Users,
          ],
          [
            "Active assignments",
            data?.summary.active,
            "Business membership enabled",
            ShieldCheck,
          ],
          [
            "Inactive assignments",
            data?.summary.inactive,
            "Business membership disabled",
            KeyRound,
          ],
          [
            "Businesses",
            data?.summary.businesses,
            "With matching staff assignments",
            Building2,
          ],
        ].map(([title, value, caption, Icon]) => (
          <div className="metric-card" key={title}>
            <div className="flex justify-between gap-2">
              <span>{title}</span>
              <Icon size={18} />
            </div>
            <h2 className="text-2xl font-bold my-3">
              {loading || !data ? "…" : value}
            </h2>
            <p>{caption}</p>
          </div>
        ))}
      </div>
      <div className="staff-access-note">
        <div>
          <UserCog size={20} />
          <p>
            Staff roles control access to a business. Platform administrator and
            support roles are managed in Access Control.
          </p>
        </div>
        <Link className="text-link" to="/access-control">
          Open Access Control →
        </Link>
      </div>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Staff directory</h2>
            <p>
              Search real accounts and manage each business assignment. Totals
              follow the filters.
            </p>
          </div>
          <span className="status-label neutral">
            {data?.total || 0} assignments
          </span>
        </div>
        <div className="panel-body staff-filters">
          <Input
            label="Search staff"
            icon={Search}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Name, email, phone or business"
          />
          <Select
            label="Staff role"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All roles</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </Select>
          <Select
            label="Assignment status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </Select>
          <Select
            label="Filter by business"
            value={businessId}
            onChange={(e) => {
              setBusinessId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All businesses</option>
            {businessId &&
              !options?.businesses.some((b) => b.id === businessId) && (
                <option value={businessId}>Selected business</option>
              )}
            {options?.businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
          <Input
            label="Find businesses"
            value={businessSearch}
            onChange={(e) => setBusinessSearch(e.target.value)}
            placeholder="Search business options"
          />
        </div>
        <div className="table-scroll">
          <table className="master-table">
            <thead>
              <tr>
                {[
                  "Staff member",
                  "Business",
                  "Role",
                  "Assignment",
                  "Added",
                  "Manage",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="empty-cell">
                    Loading staff…
                  </td>
                </tr>
              ) : data?.items.length ? (
                data.items.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <div className="person-cell">
                        <span className="account-avatar">
                          {m.user.name?.[0] || "S"}
                        </span>
                        <div>
                          <strong>{m.user.name}</strong>
                          <span>
                            {m.user.email ||
                              m.user.phone ||
                              "No contact details"}
                          </span>
                          {!m.user.isActive && (
                            <span className="text-red-700">
                              Account disabled
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong>{m.business.name}</strong>
                      <p>{m.business.status}</p>
                    </td>
                    <td>
                      <span className="status-label neutral">
                        {label(m.role)}
                      </span>
                      {m.role === "OWNER" && <p>Protected owner</p>}
                    </td>
                    <td>
                      <span
                        className={`status-label ${m.isActive ? "green" : "neutral"}`}
                      >
                        {m.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>{formatDate(m.createdAt)}</td>
                    <td>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => open(m)}
                      >
                        {m.role === "OWNER" ? "View owner" : "Manage access"}
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="empty-cell">
                    {error
                      ? "Staff could not be loaded. Retry above."
                      : "No staff assignments match these filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="panel-body staff-pagination">
          <span>
            Page {page} of {pages} · {data?.total || 0} assignments
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={loading || page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={loading || page >= pages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </section>
      <Modal
        isOpen={add}
        onClose={closeAdd}
        title="Add staff"
        description="Create a staff login or assign an existing account to an active business."
        maxWidth="max-w-xl"
      >
        <form onSubmit={create} className="space-y-4">
          {formError && (
            <div className="master-error" role="alert">
              {formError}
            </div>
          )}
          <Select
            label="Account option"
            value={form.mode}
            onChange={(e) => {
              setForm({
                ...blank,
                businessId: form.businessId,
                mode: e.target.value,
              });
              setFormError("");
              setAccountSearch("");
            }}
          >
            <option value="EXISTING">Assign existing account</option>
            <option value="NEW">Create new staff account</option>
          </Select>
          <Input
            label="Find business"
            value={businessSearch}
            onChange={(e) => setBusinessSearch(e.target.value)}
            placeholder="Search business name"
          />
          <Select
            label="Staff business"
            required
            value={form.businessId}
            onChange={(e) => setForm({ ...form, businessId: e.target.value })}
          >
            <option value="">Select active business</option>
            {options?.businesses.map((b) => (
              <option key={b.id} value={b.id} disabled={b.status !== "ACTIVE"}>
                {b.name}
                {b.status !== "ACTIVE" ? ` (${b.status})` : ""}
              </option>
            ))}
          </Select>
          {form.mode === "EXISTING" ? (
            <>
              <Input
                label="Search registered accounts"
                value={accountSearch}
                onChange={(e) => {
                  setAccountSearch(e.target.value);
                  setForm({ ...form, userId: "" });
                }}
                placeholder="Type at least 2 letters of a name or email"
              />
              <Select
                label="Staff account"
                required
                value={form.userId}
                onChange={(e) => setForm({ ...form, userId: e.target.value })}
              >
                <option value="">
                  {accountLoading ? "Searching accounts…" : "Select an account"}
                </option>
                {accountOptions.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} · {u.email || u.phone}
                  </option>
                ))}
              </Select>
              {accountSearch.trim().length >= 2 &&
                !accountLoading &&
                !accountOptions.length && (
                  <p className="text-xs text-slate-500">
                    No active accounts found. You can create a new staff
                    account.
                  </p>
                )}
            </>
          ) : (
            <>
              <Input
                label="Full name"
                required
                minLength={2}
                maxLength={160}
                autoComplete="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <Input
                label="Staff email"
                type="email"
                required
                maxLength={320}
                autoComplete="off"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              <Input
                label="Login password"
                type={showPassword ? "text" : "password"}
                required
                minLength={12}
                maxLength={128}
                autoComplete="new-password"
                helperText="At least 12 characters, including a letter and a number."
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                className="text-link flex items-center gap-1"
                type="button"
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                {showPassword ? "Hide password" : "Show password"}
              </button>
            </>
          )}
          <Select
            label="Business role"
            required
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
          >
            {roles
              .filter((r) => r.editable)
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
          </Select>
          <RolePermissions role={selectedRole} />
          <Input
            label="Reason for adding staff"
            required
            minLength={5}
            maxLength={500}
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
          />
          <p className="text-xs text-slate-500">
            Existing sessions are revoked when business access changes. No
            invitation email is sent.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={closeAdd}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={saving}
              disabled={!options || !roles.length}
            >
              Add staff
            </Button>
          </div>
        </form>
      </Modal>
      <Modal
        isOpen={!!selected}
        onClose={() => {
          if (!saving) {
            detailRequest.current++;
            setSelected(null);
            setDetail(null);
          }
        }}
        title={
          selected?.role === "OWNER" ? "Business owner" : "Manage staff access"
        }
        description={
          selected ? `${selected.user.name} · ${selected.business.name}` : ""
        }
        maxWidth="max-w-2xl"
      >
        {detailError && (
          <div className="master-error" role="alert">
            {detailError}{" "}
            {!detail && <button onClick={() => open(selected)}>Retry</button>}
          </div>
        )}
        {!detail && !detailError && <p>Loading staff details…</p>}
        {member && (
          <div className="space-y-5">
            <dl className="grid sm:grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Account</dt>
                <dd className="break-all">
                  {member.user.email || member.user.phone}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Business</dt>
                <dd>{member.business.name}</dd>
              </div>
            </dl>
            {member.role === "OWNER" ? (
              <>
                <div className="staff-role-preview">
                  Business ownership is protected. Staff controls cannot demote
                  or disable an owner.
                </div>
                <RolePermissions
                  role={roles.find((r) => r.id === member.role)}
                />
              </>
            ) : (
              <form onSubmit={save} className="space-y-4">
                <Select
                  label="Assigned role"
                  value={edit.role}
                  onChange={(e) => setEdit({ ...edit, role: e.target.value })}
                >
                  {roles
                    .filter((r) => r.editable)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                </Select>
                <Select
                  label="Business access"
                  value={String(edit.isActive)}
                  onChange={(e) =>
                    setEdit({ ...edit, isActive: e.target.value === "true" })
                  }
                >
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </Select>
                {(!member.user.isActive ||
                  member.business.status !== "ACTIVE") && (
                  <p className="text-sm text-amber-800">
                    The account and business must be active before enabling
                    staff access. Account status is controlled in Access
                    Control.
                  </p>
                )}
                <RolePermissions role={roles.find((r) => r.id === edit.role)} />
                <Input
                  label="Reason for change"
                  required
                  minLength={5}
                  maxLength={500}
                  value={edit.reason}
                  onChange={(e) => setEdit({ ...edit, reason: e.target.value })}
                />
                <p className="text-xs text-slate-500">
                  Changes affect this business assignment. Existing login
                  sessions for the account are revoked.
                </p>
                <Button
                  type="submit"
                  loading={saving}
                  disabled={
                    edit.role === member.role &&
                    edit.isActive === member.isActive
                  }
                >
                  Save staff access
                </Button>
              </form>
            )}
            <div>
              <h3 className="font-bold mb-2">Staff access history</h3>
              {detail.history.length ? (
                detail.history.map((h) => (
                  <div key={h.id} className="staff-history">
                    <strong>
                      {h.action
                        .replace("ADMIN_STAFF_", "")
                        .replaceAll("_", " ")}
                    </strong>
                    <p>{h.after?.reason || "Business staff access updated"}</p>
                    <span>
                      {formatDate(h.createdAt)} ·{" "}
                      {h.actorId
                        ? `Administrator ${h.actorId.slice(0, 8)}`
                        : "System"}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">
                  No master panel changes recorded for this assignment.
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
