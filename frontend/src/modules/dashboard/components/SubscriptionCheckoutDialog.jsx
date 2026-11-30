import React, { useEffect, useState } from "react";
import { api } from "@/shared/lib/api";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";

let checkoutScript;
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  if (!checkoutScript)
    checkoutScript = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () =>
        window.Razorpay
          ? resolve()
          : reject(new Error("Payment checkout could not load."));
      script.onerror = () => {
        checkoutScript = null;
        script.remove();
        reject(
          new Error(
            "Unable to load checkout. Check your internet connection and retry.",
          ),
        );
      };
      document.head.appendChild(script);
    });
  return checkoutScript;
}
const rupees = (amount) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    amount,
  );

export function SubscriptionCheckoutDialog({
  businessId,
  onClose,
  onActivated,
}) {
  const [pricing, setPricing] = useState(null);
  const [current, setCurrent] = useState(null);
  const [planId, setPlanId] = useState("");
  const [cycle, setCycle] = useState("MONTHLY");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/subscriptions/pricing"),
      api.get("/subscriptions/current", { params: { businessId } }),
    ])
      .then(([prices, sub]) => {
        if (active) {
          setPricing(prices.data);
          setPlanId(
            sub.data?.subscription?.planId || prices.data.plans[0]?.id || "",
          );
          setCurrent(sub.data?.subscription || null);
        }
      })
      .catch((e) => {
        if (active)
          setError(e.message || "Unable to load subscription pricing.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [businessId]);
  const plan = pricing?.plans.find((p) => p.id === planId);
  const amount = cycle === "YEARLY" ? plan?.priceYearly : plan?.priceMonthly;
  async function pay() {
    if (paying) return;
    setPaying(true);
    setError("");
    try {
      await loadCheckout();
      const orderResponse = await api.post("/subscriptions/create-order", {
        businessId,
        planId,
        billingCycle: cycle,
      });
      const order = orderResponse.data;
      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: "HeyLane",
        description: `${order.planName} · ${cycle.toLowerCase()} software subscription`,
        theme: { color: "#126A56" },
        handler: async (response) => {
          try {
            await api.post("/subscriptions/verify-payment", {
              businessId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            await onActivated?.();
            onClose();
          } catch (e) {
            setError(
              e.message ||
                "Payment confirmation is pending. Contact support with your payment reference.",
            );
          } finally {
            setPaying(false);
          }
        },
        modal: { ondismiss: () => setPaying(false) },
      });
      checkout.on("payment.failed", (response) => {
        setError(
          response.error?.description ||
            "Payment failed. You can retry checkout.",
        );
        setPaying(false);
      });
      checkout.open();
    } catch (e) {
      setError(e.message || "Unable to open payment checkout.");
      setPaying(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !paying) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md bg-white rounded-3xl">
        <DialogHeader>
          <DialogTitle>HeyLane software subscription</DialogTitle>
          <DialogDescription>
            Choose your software plan and pay securely with Razorpay.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 text-red-700 p-3 text-sm"
          >
            {error}
          </p>
        )}
        {loading ? (
          <p>Loading plans…</p>
        ) : (
          <div className="space-y-4">
            {current && (
              <div className="rounded-xl bg-slate-50 p-3 text-sm">
                Current plan: <strong>{current.plan?.name}</strong> ·{" "}
                {current.status}
                <p>
                  Paid through{" "}
                  {new Date(current.currentPeriodEnd).toLocaleDateString(
                    "en-IN",
                  )}
                </p>
              </div>
            )}
            {!pricing?.plans?.length ? (
              <p>No software plans are available. Contact HeyLane support.</p>
            ) : (
              <>
                <label className="block text-sm">
                  Software plan
                  <select
                    className="block border rounded-xl p-3 w-full mt-1"
                    value={planId}
                    onChange={(e) => setPlanId(e.target.value)}
                    disabled={paying}
                  >
                    {pricing.plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">
                  Billing cycle
                  <select
                    className="block border rounded-xl p-3 w-full mt-1"
                    value={cycle}
                    onChange={(e) => setCycle(e.target.value)}
                    disabled={paying}
                  >
                    <option value="MONTHLY">Monthly</option>
                    <option value="YEARLY">Yearly</option>
                  </select>
                </label>
                <div className="rounded-xl bg-emerald-50 p-4">
                  <strong>
                    {amount > 0
                      ? rupees(amount)
                      : "Unavailable for this billing cycle"}
                  </strong>
                  <p className="text-xs mt-1">
                    {cycle === "YEARLY" ? "One year" : "One month"} of software
                    access. Renewals require a new payment.
                  </p>
                </div>
                {Array.isArray(plan?.features) && (
                  <ul className="text-sm space-y-1">
                    {plan.features
                      .filter((f) => typeof f === "string")
                      .map((f, i) => (
                        <li key={i}>✓ {f}</li>
                      ))}
                  </ul>
                )}
                {current?.status === "ACTIVE" && current.planId !== planId && (
                  <p className="text-xs text-slate-500">
                    Changing plans starts a new period immediately. Unused time
                    on the previous plan is not carried forward.
                  </p>
                )}
                {!pricing.gatewayConfigured && (
                  <p className="text-sm text-amber-800">
                    Online payments are being configured. Contact HeyLane
                    support to arrange payment.
                  </p>
                )}
                <Button
                  className="w-full"
                  disabled={
                    paying || !(amount > 0) || !pricing.gatewayConfigured
                  }
                  onClick={pay}
                >
                  {paying
                    ? "Confirming payment…"
                    : amount > 0
                      ? `Pay ${rupees(amount)}`
                      : "Choose another billing cycle"}
                </Button>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
