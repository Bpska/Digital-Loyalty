import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, CreditCard, RefreshCw, Search } from "lucide-react";
import { adminService } from "../../services/adminService";
import { apiError } from "../../lib/api";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { formatCurrency, formatDate } from "../../lib/utils";

const blankPlan = { name: "", priceMonthly: "", priceYearly: "", features: "" };
export function SubscriptionsPage() {
  const [plans, setPlans] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState(blankPlan);
  const [search, setSearch] = useState("");
  async function load() {
    setLoading(true);
    setError("");
    try {
      const [p, s] = await Promise.all([
        adminService.getSubscriptionPlans(),
        adminService.getBusinessSubscriptions(),
      ]);
      setPlans(p);
      setSubscribers(s);
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function create(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      await adminService.createSubscriptionPlan({
        name: form.name.trim(),
        priceMonthly: Number(form.priceMonthly),
        ...(form.priceYearly !== ""
          ? { priceYearly: Number(form.priceYearly) }
          : {}),
        features: form.features
          .split(",")
          .map((f) => f.trim())
          .filter(Boolean),
      });
      setModal(false);
      await load();
    } catch (e) {
      setFormError(apiError(e));
    } finally {
      setSaving(false);
    }
  }
  const visible = subscribers.filter((s) =>
    `${s.businessName} ${s.plan} ${s.status}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="eyebrow">HEYLANE COMMERCE</span>
          <h1>
            Software subscriptions<span className="title-dot">.</span>
          </h1>
          <p>
            Manage software plans and see every business subscription and its
            payment history.
          </p>
        </div>
        <div className="heading-actions">
          <Button
            variant="secondary"
            icon={RefreshCw}
            onClick={load}
            disabled={loading}
          >
            Refresh
          </Button>
          <Link to="/software-payments" className="master-primary-link">
            <CreditCard size={18} />
            Software payments
          </Link>
          <Button
            icon={Plus}
            onClick={() => {
              setForm(blankPlan);
              setFormError("");
              setModal(true);
            }}
          >
            Create plan
          </Button>
        </div>
      </div>
      {error && (
        <div className="master-error" role="alert">
          {error} <button onClick={load}>Retry</button>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {plans.map((plan) => (
          <section key={plan.id} className="panel panel-body">
            <div className="flex justify-between gap-2">
              <h2 className="font-bold text-lg">{plan.name}</h2>
              <span
                className={`status-label ${plan.isActive ? "green" : "neutral"}`}
              >
                {plan.isActive ? "Available" : "Inactive"}
              </span>
            </div>
            <p className="text-2xl font-bold mt-4">
              {formatCurrency(plan.priceMonthly)}
              <small className="text-xs font-normal text-slate-500">
                {" "}
                / month
              </small>
            </p>
            <p className="text-sm mt-1">
              {plan.priceYearly != null
                ? `${formatCurrency(plan.priceYearly)} / year`
                : "Yearly billing unavailable"}
            </p>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              {Array.isArray(plan.features) &&
                plan.features
                  .filter((f) => typeof f === "string")
                  .map((f, i) => <li key={i}>✓ {f}</li>)}
            </ul>
          </section>
        ))}
      </div>
      {!loading && !error && !plans.length && (
        <div className="panel panel-body">
          Create a software plan to start accepting business purchases.
        </div>
      )}
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Business subscriptions</h2>
            <p>Renewals are activated by confirmed software payments.</p>
          </div>
        </div>
        <div className="panel-body">
          <Input
            label="Search subscriptions"
            icon={Search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Business, plan or subscription status"
          />
        </div>
        <div className="table-scroll">
          <table className="master-table">
            <thead>
              <tr>
                {[
                  "Business",
                  "Plan",
                  "Subscription",
                  "Paid through",
                  "Latest receipt",
                  "History",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="empty-cell">
                    Loading subscriptions…
                  </td>
                </tr>
              ) : visible.length ? (
                visible.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.businessName}</strong>
                      <p className="text-xs font-mono">{s.businessId}</p>
                    </td>
                    <td>{s.plan}</td>
                    <td>
                      <span
                        className={`status-label ${s.status === "ACTIVE" ? "green" : "neutral"}`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td>{formatDate(s.renewalDate)}</td>
                    <td>
                      {s.latestPayment ? (
                        <>
                          <strong>
                            {formatCurrency(s.latestPayment.amountPaise / 100)}
                          </strong>
                          <p>
                            {s.latestPayment.status} ·{" "}
                            {formatDate(s.latestPayment.paidAt)}
                          </p>
                        </>
                      ) : (
                        "No payment recorded"
                      )}
                    </td>
                    <td>
                      <Link
                        className="master-primary-link"
                        to={`/software-payments?businessId=${encodeURIComponent(s.businessId)}`}
                      >
                        View payments
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="empty-cell">
                    {error
                      ? "Subscriptions could not be loaded."
                      : "No subscriptions found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <Modal
        isOpen={modal}
        onClose={() => {
          if (!saving) setModal(false);
        }}
        title="Create software plan"
        description="These prices are used by the checkout and offline receipt ledger."
      >
        <form onSubmit={create} className="space-y-4">
          {formError && (
            <div className="master-error" role="alert">
              {formError}
            </div>
          )}
          <Input
            label="Plan name"
            value={form.name}
            required
            minLength={2}
            maxLength={100}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Input
            label="Monthly price (INR)"
            type="number"
            min="0.01"
            max="21474836"
            step="0.01"
            required
            value={form.priceMonthly}
            onChange={(e) => setForm({ ...form, priceMonthly: e.target.value })}
          />
          <Input
            label="Yearly price (INR, optional)"
            type="number"
            min="0.01"
            max="21474836"
            step="0.01"
            value={form.priceYearly}
            onChange={(e) => setForm({ ...form, priceYearly: e.target.value })}
          />
          <Input
            label="Included features, separated by commas"
            value={form.features}
            onChange={(e) => setForm({ ...form, features: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              type="button"
              disabled={saving}
              onClick={() => setModal(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create plan
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
