import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Clock,
  ShoppingCart,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  RefreshCw,
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

const STATUS_META = {
  IN_CART: { label: 'In Cart', bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' },
  CHECKOUT_STARTED: { label: 'Checkout Started', bg: '#eef2ff', text: '#4338ca', border: '#c7d2fe' },
  PENDING: { label: 'Pending', bg: '#fffbeb', text: '#b45309', border: '#fde68a' },
  FAILED: { label: 'Failed', bg: '#fff1f2', text: '#be123c', border: '#fecdd3' },
  ABANDONED: { label: 'Abandoned', bg: '#fff7ed', text: '#c2410c', border: '#fed7aa' },
  REMOVED: { label: 'Removed', bg: '#f4f6f4', text: '#5b6c61', border: '#dce4dd' },
  COMPLETED: { label: 'Completed', bg: '#ecfdf5', text: '#047857', border: '#a7f3d0' },
};

const STATUS_OPTIONS = [
  'IN_CART',
  'CHECKOUT_STARTED',
  'PENDING',
  'FAILED',
  'ABANDONED',
  'REMOVED',
  'COMPLETED',
];

const ITEM_TYPE_OPTIONS = ['HOTEL', 'SERVICE', 'CAFE', 'DINING', 'OTHER'];

function formatDuration(ms) {
  const totalSec = Math.max(0, Math.round((Number(ms) || 0) / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString();
}

const StatusPill = ({ status }) => {
  const meta = STATUS_META[status] || {
    label: String(status || 'Unknown').replace(/_/g, ' '),
    bg: '#f4f6f4',
    text: '#203b30',
    border: '#dce4dd',
  };
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '3px 10px',
        borderRadius: '999px',
        fontSize: '12px',
        fontWeight: 600,
        backgroundColor: meta.bg,
        color: meta.text,
        border: `1px solid ${meta.border}`,
        whiteSpace: 'nowrap',
      }}
    >
      {meta.label}
    </span>
  );
};

export const UserActivityPage = () => {
  const [activeTab, setActiveTab] = useState('mobile-usage');

  const [usageRows, setUsageRows] = useState([]);
  const [usageMeta, setUsageMeta] = useState({ total: 0, page: 1, limit: 20, totalPages: 0 });
  const [usageLoading, setUsageLoading] = useState(false);
  const [usageFilters, setUsageFilters] = useState({
    customer: '',
    businessId: '',
    from: '',
    to: '',
    page: 1,
  });

  const [cartRows, setCartRows] = useState([]);
  const [cartMeta, setCartMeta] = useState({ total: 0, page: 1, limit: 20, totalPages: 0 });
  const [cartLoading, setCartLoading] = useState(false);
  const [cartFilters, setCartFilters] = useState({
    customer: '',
    businessId: '',
    itemType: '',
    status: '',
    from: '',
    to: '',
    page: 1,
  });

  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [error, setError] = useState('');

  const loadMobileUsage = useCallback(async () => {
    setUsageLoading(true);
    setError('');
    try {
      const res = await adminService.getMobileUsageActivity({
        page: usageFilters.page,
        limit: 20,
        customer: usageFilters.customer.trim(),
        businessId: usageFilters.businessId.trim(),
        from: usageFilters.from ? new Date(usageFilters.from).toISOString() : '',
        to: usageFilters.to ? new Date(`${usageFilters.to}T23:59:59.999Z`).toISOString() : '',
      });
      setUsageRows(res.data || []);
      setUsageMeta(res.meta || { total: 0, page: 1, limit: 20, totalPages: 0 });
    } catch (e) {
      setError(e?.message || 'Failed to load mobile usage activity.');
    } finally {
      setUsageLoading(false);
    }
  }, [usageFilters]);

  const loadCartCheckout = useCallback(async () => {
    setCartLoading(true);
    setError('');
    try {
      const res = await adminService.getCartCheckoutActivity({
        page: cartFilters.page,
        limit: 20,
        customer: cartFilters.customer.trim(),
        businessId: cartFilters.businessId.trim(),
        itemType: cartFilters.itemType,
        status: cartFilters.status,
        from: cartFilters.from ? new Date(cartFilters.from).toISOString() : '',
        to: cartFilters.to ? new Date(`${cartFilters.to}T23:59:59.999Z`).toISOString() : '',
      });
      setCartRows(res.data || []);
      setCartMeta(res.meta || { total: 0, page: 1, limit: 20, totalPages: 0 });
    } catch (e) {
      setError(e?.message || 'Failed to load cart & checkout activity.');
    } finally {
      setCartLoading(false);
    }
  }, [cartFilters]);

  useEffect(() => {
    if (activeTab === 'mobile-usage') {
      loadMobileUsage();
    } else {
      loadCartCheckout();
    }
  }, [activeTab, loadMobileUsage, loadCartCheckout]);

  const openTimeline = async (itemId) => {
    setDetailLoading(true);
    setSelectedDetail(null);
    try {
      const res = await adminService.getCartCheckoutDetail(itemId);
      setSelectedDetail(res);
    } catch (e) {
      setError(e?.message || 'Failed to load item timeline.');
    } finally {
      setDetailLoading(false);
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '8px 11px',
    fontSize: '13px',
    color: '#203b30',
    backgroundColor: '#ffffff',
    border: '1px solid #d5e1d7',
    borderRadius: '9px',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '11px',
    fontWeight: 600,
    color: '#5a7263',
    marginBottom: '5px',
    letterSpacing: '0.02em',
  };

  return (
    <div className="space-y-5" style={{ fontFamily: 'Geist, system-ui, sans-serif', color: '#203b30' }}>
      <div className="page-heading">
        <div>
          <span className="eyebrow">CUSTOMER TELEMETRY</span>
          <h1>
            User Activity<span className="title-dot">.</span>
          </h1>
          <p>
            Track signed-in customer app time per screen and follow cart, checkout, payment, and abandoned orders.
          </p>
        </div>

        <div className="heading-actions">
          <div
            style={{
              display: 'inline-flex',
              padding: '4px',
              borderRadius: '11px',
              backgroundColor: '#eaf1eb',
              border: '1px solid #d5e1d7',
              gap: '4px',
            }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('mobile-usage')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '8px 14px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 600,
                border: 0,
                backgroundColor: activeTab === 'mobile-usage' ? '#103f31' : 'transparent',
                color: activeTab === 'mobile-usage' ? '#ffffff' : '#355444',
              }}
            >
              <Activity size={15} />
              Mobile Usage
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cart-checkout')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '8px 14px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 600,
                border: 0,
                backgroundColor: activeTab === 'cart-checkout' ? '#103f31' : 'transparent',
                color: activeTab === 'cart-checkout' ? '#ffffff' : '#355444',
              }}
            >
              <ShoppingCart size={15} />
              Cart &amp; Checkout
            </button>
          </div>

          <Button
            variant="secondary"
            size="sm"
            icon={RefreshCw}
            onClick={() => (activeTab === 'mobile-usage' ? loadMobileUsage() : loadCartCheckout())}
          >
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            borderRadius: '11px',
            border: '1px solid #fecdd3',
            backgroundColor: '#fff1f2',
            color: '#9f1239',
            padding: '12px 16px',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {activeTab === 'mobile-usage' ? (
        <Card>
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid #e4ebe4',
              backgroundColor: '#f7faf7',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: '12px',
            }}
          >
            <div>
              <label style={labelStyle}>Customer</label>
              <input
                type="text"
                value={usageFilters.customer}
                onChange={(e) => setUsageFilters((f) => ({ ...f, customer: e.target.value, page: 1 }))}
                placeholder="Name, phone, or email"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Business ID (9-digit optional)</label>
              <input
                type="text"
                value={usageFilters.businessId}
                onChange={(e) => setUsageFilters((f) => ({ ...f, businessId: e.target.value, page: 1 }))}
                placeholder="e.g. 482731650"
                maxLength={9}
                style={{ ...inputStyle, fontFamily: 'ui-monospace, monospace' }}
              />
            </div>
            <div>
              <label style={labelStyle}>From Date</label>
              <input
                type="date"
                value={usageFilters.from}
                onChange={(e) => setUsageFilters((f) => ({ ...f, from: e.target.value, page: 1 }))}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>To Date</label>
              <input
                type="date"
                value={usageFilters.to}
                onChange={(e) => setUsageFilters((f) => ({ ...f, to: e.target.value, page: 1 }))}
                style={inputStyle}
              />
            </div>
          </div>

          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse" style={{ fontSize: '13px' }}>
                <thead>
                  <tr
                    style={{
                      borderBottom: '1px solid #e4ebe4',
                      backgroundColor: '#f4f8f4',
                      color: '#5a7263',
                      fontSize: '11px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                    }}
                  >
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Total Active Time</th>
                    <th className="py-3 px-4">Screen Visits</th>
                    <th className="py-3 px-4">Last Activity</th>
                    <th className="py-3 px-4">Active Time Per Screen</th>
                  </tr>
                </thead>
                <tbody>
                  {usageLoading ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center" style={{ color: '#7b8e82' }}>
                        Loading mobile usage...
                      </td>
                    </tr>
                  ) : usageRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center" style={{ color: '#7b8e82' }}>
                        No mobile app activity matches the selected filters.
                      </td>
                    </tr>
                  ) : (
                    usageRows.map((row) => (
                      <tr
                        key={row.customerId}
                        style={{ borderBottom: '1px solid #edf2ed', verticalAlign: 'top' }}
                      >
                        <td className="py-3.5 px-4">
                          <div style={{ fontWeight: 600, color: '#1a392a' }}>{row.customerName}</div>
                          <div style={{ fontSize: '12px', color: '#7b8e82', marginTop: '2px' }}>
                            {row.customerPhone || row.customerEmail || row.customerId}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap" style={{ fontWeight: 600, color: '#007f5f' }}>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock size={14} />
                            {formatDuration(row.totalActiveDurationMs)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4" style={{ fontWeight: 600, color: '#203b30' }}>
                          {row.totalVisits}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap" style={{ fontSize: '12px', color: '#5a7263' }}>
                          {formatDateTime(row.lastActivityAt)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1.5">
                            {(row.screens || []).map((s) => (
                              <span
                                key={s.screenName}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  padding: '4px 9px',
                                  borderRadius: '7px',
                                  backgroundColor: '#f4f8f2',
                                  border: '1px solid #dce8db',
                                  fontSize: '12px',
                                  color: '#203b30',
                                }}
                              >
                                <strong style={{ color: '#103f31' }}>{s.screenName}</strong>
                                <span style={{ color: '#5a7263' }}>
                                  {formatDuration(s.activeDurationMs)} · {s.visits} visits
                                </span>
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid #e4ebe4',
                backgroundColor: '#f7faf7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '12px',
                color: '#5a7263',
              }}
            >
              <span>
                Total customers: <strong>{usageMeta.total}</strong> · Page {usageMeta.page} of{' '}
                {Math.max(1, usageMeta.totalPages)}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={usageFilters.page <= 1}
                  onClick={() => setUsageFilters((f) => ({ ...f, page: Math.max(1, f.page - 1) }))}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={usageFilters.page >= usageMeta.totalPages}
                  onClick={() => setUsageFilters((f) => ({ ...f, page: f.page + 1 }))}
                >
                  Next
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid #e4ebe4',
              backgroundColor: '#f7faf7',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
              gap: '12px',
            }}
          >
            <div>
              <label style={labelStyle}>Customer</label>
              <input
                type="text"
                value={cartFilters.customer}
                onChange={(e) => setCartFilters((f) => ({ ...f, customer: e.target.value, page: 1 }))}
                placeholder="Name, phone, or email"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Exact 9-Digit Business ID</label>
              <input
                type="text"
                value={cartFilters.businessId}
                onChange={(e) => setCartFilters((f) => ({ ...f, businessId: e.target.value, page: 1 }))}
                placeholder="e.g. 482731650"
                maxLength={9}
                style={{ ...inputStyle, fontFamily: 'ui-monospace, monospace' }}
              />
            </div>
            <div>
              <label style={labelStyle}>Item Type</label>
              <select
                value={cartFilters.itemType}
                onChange={(e) => setCartFilters((f) => ({ ...f, itemType: e.target.value, page: 1 }))}
                style={inputStyle}
              >
                <option value="">All Item Types</option>
                {ITEM_TYPE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Funnel Status</label>
              <select
                value={cartFilters.status}
                onChange={(e) => setCartFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
                style={inputStyle}
              >
                <option value="">All Statuses</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_META[s]?.label || s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={labelStyle}>From Date</label>
              <input
                type="date"
                value={cartFilters.from}
                onChange={(e) => setCartFilters((f) => ({ ...f, from: e.target.value, page: 1 }))}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>To Date</label>
              <input
                type="date"
                value={cartFilters.to}
                onChange={(e) => setCartFilters((f) => ({ ...f, to: e.target.value, page: 1 }))}
                style={inputStyle}
              />
            </div>
          </div>

          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse" style={{ fontSize: '13px' }}>
                <thead>
                  <tr
                    style={{
                      borderBottom: '1px solid #e4ebe4',
                      backgroundColor: '#f4f8f4',
                      color: '#5a7263',
                      fontSize: '11px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                    }}
                  >
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Business ID &amp; Name</th>
                    <th className="py-3 px-4">Item &amp; Type</th>
                    <th className="py-3 px-4">Added</th>
                    <th className="py-3 px-4">Last Activity</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Latest Failure</th>
                    <th className="py-3 px-4 text-right">Timeline</th>
                  </tr>
                </thead>
                <tbody>
                  {cartLoading ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center" style={{ color: '#7b8e82' }}>
                        Loading cart &amp; checkout activity...
                      </td>
                    </tr>
                  ) : cartRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center" style={{ color: '#7b8e82' }}>
                        No cart or checkout funnel items match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    cartRows.map((row) => (
                      <tr
                        key={row.id}
                        onClick={() => openTimeline(row.id)}
                        className="cursor-pointer hover:bg-[#f6faf6]"
                        style={{ borderBottom: '1px solid #edf2ed' }}
                      >
                        <td className="py-3.5 px-4">
                          <div style={{ fontWeight: 600, color: '#1a392a' }}>{row.customerName}</div>
                          <div style={{ fontSize: '12px', color: '#7b8e82', marginTop: '2px' }}>
                            {row.customerPhone || row.customerEmail || row.customerId}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div
                            style={{
                              fontFamily: 'ui-monospace, monospace',
                              fontSize: '12px',
                              fontWeight: 700,
                              color: '#103f31',
                            }}
                          >
                            {row.businessCode || '—'}
                          </div>
                          <div style={{ fontSize: '12px', color: '#5a7263' }}>
                            {row.businessName || 'Unassigned'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div style={{ fontWeight: 600, color: '#203b30' }}>
                            {row.itemName} {row.quantity > 1 ? `×${row.quantity}` : ''}
                          </div>
                          <span
                            style={{
                              display: 'inline-block',
                              marginTop: '3px',
                              padding: '2px 7px',
                              borderRadius: '5px',
                              fontSize: '11px',
                              fontWeight: 600,
                              backgroundColor: '#eef4ef',
                              color: '#204939',
                            }}
                          >
                            {row.itemType}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap" style={{ fontSize: '12px', color: '#5a7263' }}>
                          {formatDateTime(row.addedAt)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap" style={{ fontSize: '12px', color: '#5a7263' }}>
                          {formatDateTime(row.lastActivityAt)}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusPill status={row.status} />
                        </td>
                        <td className="py-3.5 px-4" style={{ fontSize: '12px' }}>
                          {row.latestFailureReason ? (
                            <div>
                              <div style={{ fontWeight: 600, color: '#be123c' }}>
                                {row.latestFailureReason}
                              </div>
                              {row.latestFailureAt && (
                                <div style={{ color: '#7b8e82', fontSize: '11px' }}>
                                  {formatDateTime(row.latestFailureAt)}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span style={{ color: '#9fb0a4' }}>—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              openTimeline(row.id);
                            }}
                          >
                            View
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid #e4ebe4',
                backgroundColor: '#f7faf7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '12px',
                color: '#5a7263',
              }}
            >
              <span>
                Total items: <strong>{cartMeta.total}</strong> · Page {cartMeta.page} of{' '}
                {Math.max(1, cartMeta.totalPages)}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={cartFilters.page <= 1}
                  onClick={() => setCartFilters((f) => ({ ...f, page: Math.max(1, f.page - 1) }))}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={cartFilters.page >= cartMeta.totalPages}
                  onClick={() => setCartFilters((f) => ({ ...f, page: f.page + 1 }))}
                >
                  Next
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Modal
        isOpen={Boolean(detailLoading || selectedDetail)}
        onClose={() => setSelectedDetail(null)}
        title={selectedDetail ? selectedDetail.itemName : 'Item Timeline'}
      >
        {detailLoading ? (
          <div className="py-8 text-center text-sm" style={{ color: '#7b8e82' }}>
            Loading timeline...
          </div>
        ) : (
          selectedDetail && (
            <div className="space-y-4" style={{ fontFamily: 'Geist, system-ui, sans-serif', color: '#203b30' }}>
              <div style={{ fontSize: '12px', color: '#5a7263' }}>
                <strong>{selectedDetail.customerName}</strong> · Business ID:{' '}
                <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 700, color: '#103f31' }}>
                  {selectedDetail.businessCode || '—'}
                </span>{' '}
                · {selectedDetail.businessName || 'Unassigned'}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <StatusPill status={selectedDetail.status} />
                <span
                  style={{
                    padding: '3px 9px',
                    borderRadius: '999px',
                    backgroundColor: '#eef4ef',
                    color: '#204939',
                    fontWeight: 600,
                  }}
                >
                  {selectedDetail.itemType}
                </span>
                {selectedDetail.orderOrBookingId && (
                  <span
                    style={{
                      padding: '3px 9px',
                      borderRadius: '999px',
                      backgroundColor: '#f4f8f4',
                      border: '1px solid #d5e1d7',
                      fontFamily: 'ui-monospace, monospace',
                    }}
                  >
                    Ref: {selectedDetail.orderOrBookingId}
                  </span>
                )}
              </div>

              <div
                style={{
                  borderLeft: '2px solid #d5e1d7',
                  paddingLeft: '16px',
                  marginLeft: '6px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                {(selectedDetail.timeline || []).map((ev) => (
                  <div key={ev.id}>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1.5"
                        style={{ fontSize: '13px', fontWeight: 600, color: '#1a392a' }}
                      >
                        {ev.stage === 'COMPLETED' ? (
                          <CheckCircle2 size={15} color="#047857" />
                        ) : ev.stage === 'FAILED' ? (
                          <AlertCircle size={15} color="#be123c" />
                        ) : (
                          <HelpCircle size={15} color="#7b8e82" />
                        )}
                        {ev.eventType.replace(/_/g, ' ')} ({STATUS_META[ev.stage]?.label || ev.stage})
                      </span>
                      <span style={{ fontSize: '12px', color: '#7b8e82' }}>{formatDateTime(ev.occurredAt)}</span>
                    </div>
                    <div style={{ fontSize: '12px', color: '#5a7263', marginTop: '2px' }}>
                      Source: {ev.source}
                      {ev.reasonLabel ? ` · Reason: ${ev.reasonLabel}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        )}
      </Modal>
    </div>
  );
};
