import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  Building2,
  CreditCard,
  TrendingUp,
  Users,
  PhoneCall,
  CheckCircle2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { useAuth } from '../../store/authStore';
import { apiError } from '../../lib/api';
import { readableLabel, displayValue, auditDate } from '../../lib/auditPresentation';
import { Input, Select } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/tables/DataTable';
import { leadApi, INTERESTS, STAGES, RESULTS, metricLabels, businessMetricLabels, localDate } from './leadApi';

const formatMoneyPaise = (paise, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: currency || 'INR', maximumFractionDigits: 2 }).format((Number(paise || 0)) / 100);

const label = value => ({ FOLLOW_UP: 'Follow-up', NOT_ASSESSED: 'Not Assessed', MAYBE_INTERESTED: 'Maybe Interested',
  NOT_INTERESTED: 'Not Interested', NO_ANSWER: 'No Answer', WRONG_NUMBER: 'Wrong Number', CALLBACK_REQUESTED: 'Callback Requested' })[value] || readableLabel(value);
const stamp = value => value ? auditDate(value) : 'Not set';
const defaultOptions = { staff: [], sources: [], products: [] };
function Choice({ label: title, values, ...props }) {
  return <Select label={title} {...props}>{values.map(value => <option key={value} value={value}>{value ? label(value) : 'All'}</option>)}</Select>;
}
function ErrorBox({ error }) { return error ? <div className="master-error" role="alert">{error}</div> : null; }
function PermissionDenied() { return <div className="panel p-6">You do not have permission to view this page. Ask your administrator to update Roles &amp; Permissions.</div>; }
function useOptions() {
  const [options, setOptions] = useState(defaultOptions);
  const [error, setError] = useState('');
  useEffect(() => { let active = true; leadApi.options().then(data => { if (active) setOptions(data); }).catch(e => { if (active) setError(apiError(e)); }); return () => { active = false; }; }, []);
  return { options, optionsError: error };
}
function StaffSelect({ options, ...props }) {
  return <Select label="Assigned staff" {...props}><option value="">Unassigned</option>{options.staff.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</Select>;
}
function ContactFields({ form, setForm, options }) {
  const update = key => e => setForm({ ...form, [key]: e.target.value });
  return <>
    <Input label="Contact name" required maxLength={160} minLength={2} value={form.contactName || ''} onChange={update('contactName')} />
    <Input label="Company" maxLength={200} value={form.company || ''} onChange={update('company')} />
    <Input label="Phone (include country code)" type="tel" maxLength={30} value={form.phone || ''} onChange={update('phone')} />
    <Input label="Email" type="email" maxLength={320} value={form.email || ''} onChange={update('email')} />
    <Input label="Lead source" required maxLength={120} list="lead-sources" value={form.source || ''} onChange={update('source')} />
    <datalist id="lead-sources">{options.sources.map(s => <option key={s} value={s} />)}</datalist>
    <Input label="Product or service of interest" required maxLength={160} list="lead-products" value={form.product || ''} onChange={update('product')} />
    <datalist id="lead-products">{options.products.map(s => <option key={s} value={s} />)}</datalist>
    <label className="sm:col-span-2">Notes<textarea className="lead-textarea" maxLength={5000} value={form.notes || ''} onChange={update('notes')} /></label>
    <label className="flex items-center gap-2 sm:col-span-2"><input type="checkbox" checked={Boolean(form.doNotContact)} onChange={e => setForm({ ...form, doNotContact: e.target.checked })} />Do not contact this lead</label>
  </>;
}

export function NewLeadPage() {
  const { hasPermission } = useAuth();
  return hasPermission('leads:read') && hasPermission('leads:create') ? <NewLead /> : <PermissionDenied />;
}
function NewLead() {
  const { hasPermission } = useAuth();
  const { options, optionsError } = useOptions();
  const [form, setForm] = useState({});
  const [duplicates, setDuplicates] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  async function submit(e) {
    e.preventDefault(); setSaving(true); setError(''); setDuplicates([]);
    try {
      if (!form.phone?.trim() && !form.email?.trim()) throw new Error('Enter a phone number or email.');
      const contacts = { ...(form.phone?.trim() ? { phone: form.phone.trim() } : {}), ...(form.email?.trim() ? { email: form.email.trim() } : {}) };
      const matches = await leadApi.duplicates(contacts);
      if (matches.items.length) { setDuplicates(matches.items); return; }
      const { assignedUserId, phone, email, ...rest } = form;
      const lead = await leadApi.create({ ...rest, ...contacts, ...(hasPermission('leads:assign') ? { assignedUserId: assignedUserId || null } : {}) });
      navigate(`/marketing/leads/${lead.id}`);
    } catch (err) {
      setError(apiError(err));
      // A concurrent creation can win after the initial duplicate check.
      if (err?.response?.status === 409) {
        try { setDuplicates((await leadApi.duplicates({ ...(form.phone ? { phone: form.phone } : {}), ...(form.email ? { email: form.email } : {}) })).items); } catch { /* Show the original save error. */ }
      }
    } finally { setSaving(false); }
  }
  return <div className="page-stack"><div className="page-heading"><div><span className="eyebrow">MARKETING PANEL</span><h1>New Lead</h1><p>Provide a phone number or email. Existing contacts are checked before saving.</p></div><Link to="/marketing/leads">Lead Management</Link></div>
    <ErrorBox error={error || optionsError} />
    {duplicates.length > 0 && <section className="panel p-5" role="status"><h2 className="font-semibold">Matching leads already exist</h2><p>Open a matching lead to update its details or record a call.</p>{duplicates.map(lead => <p className="py-2" key={lead.id}><Link className="text-link" to={`/marketing/leads/${lead.id}`}>{lead.contactName} | {lead.company || 'No company'} | {lead.phone || lead.email}</Link></p>)}</section>}
    <form onSubmit={submit} className="panel p-5 grid grid-cols-1 sm:grid-cols-2 gap-4"><ContactFields form={form} setForm={setForm} options={options} />
      {hasPermission('leads:assign') && <StaffSelect options={options} value={form.assignedUserId || ''} onChange={e => setForm({ ...form, assignedUserId: e.target.value })} />}
      <div className="sm:col-span-2"><Button type="submit" disabled={saving}>{saving ? 'Checking and saving...' : 'Create lead'}</Button></div>
    </form></div>;
}

export function LeadsPage({ mode = 'management' }) {
  const { hasPermission } = useAuth();
  return hasPermission('leads:read') && (mode !== 'ceo' || hasPermission('leads:overview')) ? <LeadList key={mode} mode={mode} /> : <PermissionDenied />;
}
function LeadList({ mode }) {
  const { hasPermission } = useAuth();
  const { options, optionsError } = useOptions();
  const [draft, setDraft] = useState({});
  const [query, setQuery] = useState({ page: 1 });
  const [data, setData] = useState({ items: [], total: 0 });
  const [overview, setOverview] = useState(null);
  const [bizOverview, setBizOverview] = useState(null);
  const [bizError, setBizError] = useState('');
  const [bizMetric, setBizMetric] = useState(null);
  const [bizDrilldown, setBizDrilldown] = useState({ items: [], total: 0, page: 1 });
  const [bizLoading, setBizLoading] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const navigate = useNavigate();
  useEffect(() => {
    const refresh = () => { if (!document.hidden) setRevision(v => v + 1); };
    const interval = setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    return () => { clearInterval(interval); window.removeEventListener('focus', refresh); };
  }, []);
  useEffect(() => {
    let active = true; setLoading(true); setError(''); setBizError('');
    const params = { ...query, ...(mode === 'calls' ? { queue: 'calling' } : {}) };
    const bizParams = { from: query.from, to: query.to, search: query.search };
    Promise.all([
      leadApi.list(params),
      mode === 'ceo' ? leadApi.overview(query) : Promise.resolve(null),
      mode === 'ceo' ? leadApi.businessOverview(bizParams).catch(e => ({ __error: apiError(e) })) : Promise.resolve(null),
    ])
      .then(([next, counts, biz]) => {
        if (!active) return;
        setData(next);
        setOverview(counts);
        if (biz?.__error) {
          setBizError(biz.__error);
          setBizOverview(null);
        } else {
          setBizOverview(biz);
        }
      })
      .catch(e => { if (active) { setError(apiError(e)); setData({ items: [], total: 0 }); setOverview(null); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [query, mode, revision]);
  useEffect(() => {
    if (mode !== 'ceo' || !bizMetric) return;
    let active = true; setBizLoading(true);
    leadApi.businessDrilldown({
      businessMetric: bizMetric,
      from: query.from,
      to: query.to,
      search: query.search,
      page: bizDrilldown.page || 1,
    })
      .then(res => { if (active) setBizDrilldown(res); })
      .catch(e => { if (active) { setBizError(apiError(e)); setBizDrilldown({ items: [], total: 0, page: 1 }); } })
      .finally(() => { if (active) setBizLoading(false); });
    return () => { active = false; };
  }, [mode, bizMetric, bizDrilldown.page, query.from, query.to, query.search, revision]);
  const update = key => e => setDraft({ ...draft, [key]: e.target.value });
  const columns = [
    { key: 'contactName', label: 'Contact', render: (v, row) => <Link className="font-semibold text-link" to={`/marketing/leads/${row.id}`}>{v}{row.doNotContact && <span className="block text-red-700">Do not contact</span>}</Link> },
    { key: 'company', label: 'Company' },
    { key: 'phone', label: 'Phone / email', render: (_, row) => <div>{row.phone || 'No phone'}<br />{row.email || 'No email'}</div> },
    { key: 'source', label: 'Source' }, { key: 'product', label: 'Product / service' },
    { key: 'assignedUser', label: 'Assigned staff', render: v => v?.name || 'Unassigned' },
    { key: 'interest', label: 'Interest level', render: label },
    { key: 'lastCallResult', label: 'Last call result', render: v => v ? label(v) : 'No calls yet' },
    { key: 'nextFollowUpAt', label: 'Next follow-up', render: stamp },
    { key: 'stage', label: 'Lead stage', render: label },
    { key: '_count', label: 'Call attempts (all time)', render: v => v?.calls || 0 },
  ];
  return <div className="page-stack"><div className="page-heading"><div><span className="eyebrow">{mode === 'ceo' ? 'CEO PANEL' : 'MARKETING PANEL'}</span><h1>{mode === 'ceo' ? 'Lead Overview' : mode === 'calls' ? 'Cold Calls' : 'Lead Management'}</h1>
    <p>{mode === 'calls' ? 'Your assigned leads and leads due for follow-up. Do-not-contact and closed leads are excluded.' : 'Shared lead records. This page refreshes every 30 seconds and when you return to this window.'}</p></div>
    <div className="flex gap-3"><Button variant="secondary" onClick={() => setRevision(v => v + 1)}>Refresh</Button>{hasPermission('leads:create') && <Link className="master-primary-link" to="/marketing/leads/new">New Lead</Link>}</div></div>
    <ErrorBox error={error || optionsError} />
    <form className="panel p-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3" onSubmit={e => { e.preventDefault(); setQuery({ ...Object.fromEntries(Object.entries(draft).filter(([, v]) => v)), page: 1 }); }}>
      <Input label="Search contacts or companies" value={draft.search || ''} onChange={update('search')} />
      <Input label="From date (UTC)" type="date" value={draft.from || ''} onChange={update('from')} />
      <Input label="To date (UTC, inclusive)" type="date" value={draft.to || ''} onChange={update('to')} />
      <Select label="Assigned staff" value={draft.assignedUserId || ''} onChange={update('assignedUserId')}><option value="">All staff</option>{options.staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
      <Select label="Source" value={draft.source || ''} onChange={update('source')}><option value="">All sources</option>{options.sources.map(s => <option key={s}>{s}</option>)}</Select>
      <Select label="Product or service" value={draft.product || ''} onChange={update('product')}><option value="">All products / services</option>{options.products.map(s => <option key={s}>{s}</option>)}</Select>
      {mode !== 'ceo' && <><Choice label="Interest level" values={['', ...INTERESTS]} value={draft.interest || ''} onChange={update('interest')} /><Choice label="Lead stage" values={['', ...STAGES]} value={draft.stage || ''} onChange={update('stage')} /></>}
      <div className="flex items-end gap-3"><Button type="submit">Apply filters</Button><Button variant="secondary" type="button" onClick={() => { setDraft({}); setQuery({ page: 1 }); }}>Clear</Button></div>
    </form>
    {mode === 'ceo' && (
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-teal-700">Platform Operations</span>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">Business Overview</h2>
            <p className="text-xs text-slate-500">
              Completed business registrations, current status snapshot, and confirmed platform software payments (customer booking/order payments excluded). Click any card or status bar to drill down.
            </p>
          </div>
          {bizOverview?.refreshedAt && <span className="text-xs font-medium text-slate-400">Updated {stamp(bizOverview.refreshedAt)}</span>}
        </div>
        {bizError && <div className="master-error" role="alert">Business payment / overview data unavailable: {bizError}</div>}
        {bizOverview?.summary && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {[
              {
                key: 'totalRegistered',
                title: businessMetricLabels.totalRegistered,
                value: bizOverview.summary.totalRegistered.count,
                meta: bizOverview.summary.totalRegistered.label,
                badge: 'Current snapshot',
                icon: Building2,
                iconClass: 'bg-teal-50 text-teal-700',
                unavailable: false,
              },
              {
                key: 'newRegistrations',
                title: businessMetricLabels.newRegistrations,
                value: bizOverview.summary.newRegistrations.count,
                meta: bizOverview.summary.newRegistrations.label,
                badge: query.from || query.to ? 'Selected period' : 'All time',
                icon: TrendingUp,
                iconClass: 'bg-sky-50 text-sky-700',
                unavailable: false,
              },
              {
                key: 'businessesPaid',
                title: businessMetricLabels.businessesPaid,
                value: bizOverview.summary.businessesPaid.available ? bizOverview.summary.businessesPaid.count : 'Unavailable',
                meta: bizOverview.summary.businessesPaid.available ? bizOverview.summary.businessesPaid.label : 'Payment data could not be verified',
                badge: query.from || query.to ? 'Selected period' : 'All time',
                icon: Users,
                iconClass: 'bg-emerald-50 text-emerald-700',
                unavailable: !bizOverview.summary.businessesPaid.available,
              },
              {
                key: 'paymentsReceived',
                title: businessMetricLabels.paymentsReceived,
                value: bizOverview.summary.paymentsReceived.available
                  ? formatMoneyPaise(bizOverview.summary.paymentsReceived.amountPaise, bizOverview.summary.paymentsReceived.currency)
                  : 'Unavailable',
                meta: bizOverview.summary.paymentsReceived.available
                  ? `${bizOverview.summary.paymentsReceived.paymentCount} confirmed payment(s) · Refunds: ${formatMoneyPaise(bizOverview.summary.paymentsReceived.refundedPaise, bizOverview.summary.paymentsReceived.currency)} · ${bizOverview.summary.paymentsReceived.label}`
                  : (bizOverview.summary.paymentsReceived.error || 'Business payment data could not be verified'),
                badge: query.from || query.to ? 'Selected period' : 'All time',
                icon: CreditCard,
                iconClass: 'bg-teal-50 text-teal-700',
                unavailable: !bizOverview.summary.paymentsReceived.available,
              },
              {
                key: 'activeBusinesses',
                title: businessMetricLabels.activeBusinesses,
                value: bizOverview.summary.activeBusinesses.count,
                meta: bizOverview.summary.activeBusinesses.label,
                badge: 'Current snapshot',
                icon: CheckCircle2,
                iconClass: 'bg-emerald-50 text-emerald-700',
                unavailable: false,
              },
              {
                key: 'deactivatedBusinesses',
                title: businessMetricLabels.deactivatedBusinesses,
                value: bizOverview.summary.deactivatedBusinesses.count,
                meta: `Suspended: ${bizOverview.summary.deactivatedBusinesses.breakdown.suspended} · Deleted: ${bizOverview.summary.deactivatedBusinesses.breakdown.deleted} · Past due: ${bizOverview.summary.deactivatedBusinesses.breakdown.pastDue}${bizOverview.summary.deactivatedBusinesses.breakdown.pending ? ` · Pending: ${bizOverview.summary.deactivatedBusinesses.breakdown.pending}` : ''}`,
                badge: 'Current snapshot',
                icon: AlertCircle,
                iconClass: 'bg-rose-50 text-rose-700',
                unavailable: false,
              },
            ].map(card => {
              const Icon = card.icon;
              return (
                <button
                  type="button"
                  key={card.key}
                  disabled={card.unavailable}
                  onClick={() => { setBizMetric(card.key); setBizDrilldown(prev => ({ ...prev, page: 1 })); }}
                  aria-pressed={bizMetric === card.key}
                  className={`bg-white rounded-3xl p-5 border border-slate-200 shadow-sm text-left transition hover:border-teal-300 ${bizMetric === card.key ? 'ring-2 ring-teal-600' : ''} ${card.unavailable ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{card.title}</span>
                    <span className={`h-8 w-8 rounded-xl flex items-center justify-center ${card.iconClass}`}><Icon size={16} /></span>
                  </div>
                  <strong className="block text-3xl font-black text-slate-900 tracking-tight my-2">{card.value}</strong>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>{card.meta}</span>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">{card.badge}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
        {bizOverview?.charts && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
              <div>
                <h3 className="font-black text-base text-slate-900 tracking-tight">New Business Registrations</h3>
                <p className="text-xs text-slate-400">Completed registrations by {bizOverview.charts.granularity} ({query.from || query.to ? 'selected period' : 'all time'})</p>
              </div>
              <div className="h-56 w-full">
                {bizOverview.charts.registrationsTrend?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={bizOverview.charts.registrationsTrend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <defs>
                        <linearGradient id="ceoRegGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0F766E" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#0F766E" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                      <XAxis dataKey="label" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} />
                      <Area type="monotone" dataKey="count" name="Registrations" stroke="#0F766E" strokeWidth={3} fill="url(#ceoRegGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">No completed registrations in this period.</div>
                )}
              </div>
            </div>

            <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
              <div>
                <h3 className="font-black text-base text-slate-900 tracking-tight">Business Payments Received</h3>
                <p className="text-xs text-slate-400">Confirmed platform payments ({bizOverview.summary?.paymentsReceived?.currency || 'INR'}) · {query.from || query.to ? 'selected period' : 'all time'}</p>
              </div>
              <div className="h-56 w-full">
                {!bizOverview.summary?.paymentsReceived?.available ? (
                  <div className="h-full flex items-center justify-center text-xs text-rose-600">Business payment data unavailable.</div>
                ) : bizOverview.charts.paymentsTrend?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={bizOverview.charts.paymentsTrend} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                      <defs>
                        <linearGradient id="ceoPayGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0284C7" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#0284C7" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                      <XAxis dataKey="label" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={v => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`} />
                      <Tooltip formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Confirmed Payments']} contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} />
                      <Area type="monotone" dataKey="amountInr" name="Confirmed (INR)" stroke="#0284C7" strokeWidth={3} fill="url(#ceoPayGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">No confirmed business payments in this period.</div>
                )}
              </div>
            </div>

            <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-black text-base text-slate-900 tracking-tight">Business Status Breakdown</h3>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">Current snapshot</span>
                </div>
                <p className="text-xs text-slate-400">Live active, suspended, past due, deleted &amp; pending accounts</p>
                <div className="space-y-3 mt-4">
                  {(bizOverview.charts.statusBreakdown?.items || []).map(item => {
                    const total = bizOverview.charts.statusBreakdown?.total || 0;
                    const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
                    const targetMetric = item.status === 'ACTIVE' ? 'activeBusinesses' : item.status === 'PENDING' ? 'totalRegistered' : 'deactivatedBusinesses';
                    return (
                      <button
                        type="button"
                        key={item.status}
                        onClick={() => { setBizMetric(targetMetric); setBizDrilldown(prev => ({ ...prev, page: 1 })); }}
                        className="w-full text-left group"
                      >
                        <div className="flex items-center justify-between text-xs font-semibold mb-1">
                          <span className="flex items-center gap-1.5 text-slate-700 group-hover:text-teal-700">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                            {item.label}
                          </span>
                          <span className="font-mono text-slate-900 font-bold">{item.count} ({pct}%)</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, backgroundColor: item.color }} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="text-[11px] text-slate-400">Snapshot at {stamp(bizOverview.charts.statusBreakdown?.snapshotAt)}</p>
            </div>
          </div>
        )}
        {bizMetric && (
          <section className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100">
              <div>
                <h3 className="font-black text-base text-slate-900">{businessMetricLabels[bizMetric]}: {bizDrilldown.total} business(es)</h3>
                <p className="text-xs text-slate-500">Showing 9-digit Business ID, business name, registration date, current status, and confirmed platform payment details.</p>
              </div>
              <Button variant="secondary" type="button" onClick={() => setBizMetric(null)}>Close drill-down</Button>
            </div>
            <DataTable
              columns={[
                { key: 'businessCode', label: 'Business ID (9-digit)', render: v => <span className="font-mono font-semibold text-slate-900">{v}</span> },
                { key: 'name', label: 'Business name', render: (v, row) => <div><span className="font-semibold text-slate-900">{v}</span>{row.category && <span className="block text-xs text-slate-500">{row.category}</span>}</div> },
                { key: 'createdAt', label: 'Registration date', render: stamp },
                { key: 'status', label: 'Current status', render: v => <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-800">{v}</span> },
                {
                  key: 'confirmedTotalPaise',
                  label: 'Confirmed platform payments',
                  render: (_, row) => row.confirmedPaymentCount > 0
                    ? <div><span className="font-semibold">{formatMoneyPaise(row.confirmedTotalPaise, row.currency)}</span><span className="block text-xs text-slate-500">{row.confirmedPaymentCount} payment(s){row.refundedTotalPaise > 0 ? ` · Refunded ${formatMoneyPaise(row.refundedTotalPaise, row.currency)}` : ''} · Last: {stamp(row.latestPaidAt)}</span></div>
                    : <span className="text-xs text-slate-400">No confirmed payments in period</span>,
                },
              ]}
              data={bizDrilldown.items || []}
              loading={bizLoading}
              totalItems={bizDrilldown.total || 0}
              currentPage={bizDrilldown.page || 1}
              pageSize={20}
              onPageChange={page => setBizDrilldown(prev => ({ ...prev, page }))}
            />
          </section>
        )}
      </section>
    )}
    {mode === 'ceo' && overview && (
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-teal-700">Marketing Pipeline</span>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">Marketing Lead Overview</h2>
            <p className="text-xs text-slate-500">
              Shared lead records, cold call attempts, unique leads reached, and follow-ups due. Click any card or interest segment to view matching leads.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-400">Updated {stamp(overview.refreshedAt)}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Object.entries(overview.summary).map(([key, value]) => (
            <button
              type="button"
              key={key}
              onClick={() => setQuery({ ...query, metric: key, interest: undefined, page: 1 })}
              aria-pressed={query.metric === key}
              className={`bg-white rounded-3xl p-5 border border-slate-200 shadow-sm text-left transition hover:border-teal-300 ${query.metric === key ? 'ring-2 ring-teal-600' : ''}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{metricLabels[key]}</span>
                <span className="h-8 w-8 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                  {key === 'attempts' || key === 'reached' ? <PhoneCall size={15} /> : key === 'due' ? <Clock size={15} /> : <TrendingUp size={15} />}
                </span>
              </div>
              <strong className="block text-3xl font-black text-slate-900 tracking-tight my-2">{value.count}</strong>
              <p className="text-xs text-slate-500">{value.dateBasis}</p>
            </button>
          ))}
        </div>
        {overview.charts && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
              <div>
                <h3 className="font-black text-base text-slate-900 tracking-tight">New Leads Trend</h3>
                <p className="text-xs text-slate-400">Marketing leads created by {overview.charts.granularity} ({query.from || query.to ? 'selected period' : 'all time'})</p>
              </div>
              <div className="h-56 w-full">
                {overview.charts.newLeadsTrend?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={overview.charts.newLeadsTrend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <defs>
                        <linearGradient id="ceoLeadsGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0F766E" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#0F766E" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                      <XAxis dataKey="label" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} />
                      <Area type="monotone" dataKey="count" name="New Leads" stroke="#0F766E" strokeWidth={3} fill="url(#ceoLeadsGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">No leads created in this period.</div>
                )}
              </div>
            </div>

            <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
              <div>
                <h3 className="font-black text-base text-slate-900 tracking-tight">Cold Calls: Attempts vs Reached</h3>
                <p className="text-xs text-slate-400">Repeated calls counted as attempts; each reached lead counted once per {overview.charts.granularity}</p>
              </div>
              <div className="h-56 w-full">
                {overview.charts.coldCallsTrend?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.charts.coldCallsTrend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                      <XAxis dataKey="label" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="attempts" name="Total Attempts" fill="#0F766E" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="uniqueLeadsReached" name="Unique Leads Reached" fill="#0284C7" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">No cold calls logged in this period.</div>
                )}
              </div>
            </div>

            <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-black text-base text-slate-900 tracking-tight">Lead Interest Breakdown</h3>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">{query.from || query.to ? 'Selected period' : 'Current'}</span>
                </div>
                <p className="text-xs text-slate-400">Click any segment to filter matching leads below</p>
                <div className="space-y-3 mt-4">
                  {(overview.charts.interestBreakdown?.items || []).map(item => {
                    const total = overview.charts.interestBreakdown?.total || 0;
                    const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
                    return (
                      <button
                        type="button"
                        key={item.key}
                        onClick={() => setQuery({ ...query, interest: item.key, metric: undefined, page: 1 })}
                        className="w-full text-left group"
                      >
                        <div className="flex items-center justify-between text-xs font-semibold mb-1">
                          <span className="flex items-center gap-1.5 text-slate-700 group-hover:text-teal-700">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                            {item.label}
                          </span>
                          <span className="font-mono text-slate-900 font-bold">{item.count} ({pct}%)</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, backgroundColor: item.color }} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="text-[11px] text-slate-400">Total matching leads: {overview.charts.interestBreakdown?.total ?? 0}</p>
            </div>
          </div>
        )}
      </section>
    )}
    <section className="panel"><div className="p-4 flex flex-wrap justify-between gap-3"><h2 className="font-semibold">{query.metric ? metricLabels[query.metric] : 'Leads'}: {data.total} unique leads</h2><span className="text-xs text-slate-500">{query.metric === 'attempts' ? 'One row per lead, even when a lead has several matching calls.' : `Date basis: ${overview?.summary?.[query.metric || 'total']?.dateBasis || 'Lead creation date'}`}</span></div>
      <DataTable columns={columns} data={data.items} loading={loading} totalItems={data.total} currentPage={query.page} pageSize={20} onPageChange={page => setQuery({ ...query, page })} onRowClick={row => navigate(`/marketing/leads/${row.id}`)} />
    </section></div>;
}

export function LeadDetailPage() {
  const { hasPermission } = useAuth();
  const { id } = useParams();
  return hasPermission('leads:read') ? <LeadDetail key={id} /> : <PermissionDenied />;
}
function LeadDetail() {
  const { id } = useParams();
  const { hasPermission } = useAuth();
  const { options, optionsError } = useOptions();
  const [lead, setLead] = useState(null), [form, setForm] = useState({});
  const [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false), [revision, setRevision] = useState(0), [page, setPage] = useState(1);
  const newCall = () => ({ operationId: crypto.randomUUID(), calledAt: localDate(new Date()), result: 'ANSWERED', interest: 'NOT_ASSESSED', notes: '', nextFollowUpAt: '' });
  const [call, setCall] = useState(newCall);
  useEffect(() => {
    let active = true; setError('');
    leadApi.detail(id, page).then(data => { if (active) {
      setLead(data); setForm({ contactName: data.contactName, company: data.company || '', phone: data.phone || '', email: data.email || '', source: data.source, product: data.product, notes: data.notes || '', interest: data.interest, stage: data.stage, nextFollowUpAt: localDate(data.nextFollowUpAt), doNotContact: data.doNotContact, assignedUserId: data.assignedUserId || '' });
      setCall(previous => ({ ...previous, interest: data.interest, nextFollowUpAt: localDate(data.nextFollowUpAt) }));
    } }).catch(e => { if (active) setError(apiError(e)); });
    return () => { active = false; };
  }, [id, revision, page]);
  async function save(e, kind) {
    e.preventDefault(); setSaving(true); setError(''); setNotice('');
    try {
      if (kind === 'call') {
        const { interest, ...rest } = call;
        await leadApi.call(id, { ...rest, calledAt: new Date(call.calledAt).toISOString(), nextFollowUpAt: call.nextFollowUpAt ? new Date(call.nextFollowUpAt).toISOString() : null,
          ...(['ANSWERED', 'CALLBACK_REQUESTED'].includes(call.result) ? { interest } : {}) });
        setCall(newCall());
      } else if (kind === 'assign') await leadApi.assign(id, form.assignedUserId || null);
      else {
        const { assignedUserId, ...rest } = form;
        await leadApi.update(id, { ...rest, phone: form.phone || null, email: form.email || null, nextFollowUpAt: form.nextFollowUpAt ? new Date(form.nextFollowUpAt).toISOString() : null });
      }
      setNotice('Saved. Marketing and CEO views will read this same record.'); setRevision(v => v + 1);
    } catch (err) { setError(apiError(err)); } finally { setSaving(false); }
  }
  if (!lead) return <div className="page-stack"><ErrorBox error={error} /><p>{error ? 'Could not load this lead.' : 'Loading lead...'}</p><Link to="/marketing/leads">Back to leads</Link></div>;
  return <div className="page-stack"><div className="page-heading"><div><span className="eyebrow">SHARED LEAD RECORD</span><h1>{lead.contactName}</h1><p>{lead.company || 'No company'} | {label(lead.stage)} | {label(lead.interest)}</p></div><Link to="/marketing/leads">Back to Lead Management</Link></div>
    <ErrorBox error={error || optionsError} />{notice && <p className="master-success" role="status">{notice}</p>}
    {lead.doNotContact && <p className="master-error" role="status">Do not contact. Call logging is blocked until an authorized editor changes this preference.</p>}
    <section className="panel p-5"><h2 className="font-semibold mb-3">Contact and latest outcome</h2><div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><p>Contact: {lead.phone || lead.email}</p><p>Source: {lead.source}</p><p>Product / service: {lead.product}</p><p>Assigned to: {lead.assignedUser?.name || 'Unassigned'}</p><p>Last call: {lead.lastCallResult ? label(lead.lastCallResult) : 'No calls yet'} | {stamp(lead.lastCalledAt)}</p><p>Next follow-up: {stamp(lead.nextFollowUpAt)}</p><p className="sm:col-span-2 whitespace-pre-wrap">Notes: {lead.notes || 'No notes yet'}</p></div></section>
    {hasPermission('leads:edit') && <form className="panel p-5 grid grid-cols-1 sm:grid-cols-2 gap-4" onSubmit={e => save(e, 'edit')}><h2 className="sm:col-span-2 font-semibold">Edit lead</h2><ContactFields form={form} setForm={setForm} options={options} /><Choice label="Interest level" values={INTERESTS} value={form.interest} onChange={e => setForm({ ...form, interest: e.target.value })} /><Choice label="Lead stage" values={STAGES} value={form.stage} onChange={e => setForm({ ...form, stage: e.target.value })} /><Input label="Next follow-up (local time)" type="datetime-local" value={form.nextFollowUpAt} onChange={e => setForm({ ...form, nextFollowUpAt: e.target.value })} /><div className="sm:col-span-2"><Button type="submit" disabled={saving}>Save lead details</Button></div></form>}
    {hasPermission('leads:assign') && <form className="panel p-5 flex flex-wrap gap-4 items-end" onSubmit={e => save(e, 'assign')}><div className="min-w-60"><StaffSelect options={options} value={form.assignedUserId || ''} onChange={e => setForm({ ...form, assignedUserId: e.target.value })} /></div><Button type="submit" disabled={saving}>Save assignment</Button></form>}
    {hasPermission('leads:call') && <form className="panel p-5 grid grid-cols-1 sm:grid-cols-2 gap-4" onSubmit={e => save(e, 'call')}><h2 className="sm:col-span-2 font-semibold">Record a cold call</h2><Input label="Call date and time (local time)" required type="datetime-local" value={call.calledAt} onChange={e => setCall({ ...call, calledAt: e.target.value })} /><Choice label="Call result" values={RESULTS} value={call.result} onChange={e => setCall({ ...call, result: e.target.value })} /><Choice label="Customer interest" values={INTERESTS} disabled={!['ANSWERED', 'CALLBACK_REQUESTED'].includes(call.result)} value={call.interest} onChange={e => setCall({ ...call, interest: e.target.value })} /><Input label="Next follow-up (local time)" type="datetime-local" value={call.nextFollowUpAt} onChange={e => setCall({ ...call, nextFollowUpAt: e.target.value })} /><p className="sm:col-span-2 text-xs text-slate-500">Caller comes from your signed-in account. No Answer, Busy, and Wrong Number keep the customer's existing interest level.</p><label className="sm:col-span-2">Call notes<textarea className="lead-textarea" maxLength={5000} value={call.notes} onChange={e => setCall({ ...call, notes: e.target.value })} /></label><div><Button type="submit" disabled={saving || lead.doNotContact}>Save call attempt</Button></div></form>}
    <section className="panel p-5 space-y-3"><h2 className="font-semibold">Call history ({lead.callCount} attempts)</h2>{lead.calls.length ? lead.calls.map(attempt => <article className="border rounded-lg p-3" key={attempt.id}><p className="font-semibold">{label(attempt.result)} | {attempt.caller?.name || 'Caller unavailable'}</p><p className="text-sm text-slate-500">{stamp(attempt.calledAt)} | Interest recorded: {attempt.interest ? label(attempt.interest) : 'Unchanged'} | Follow-up recorded: {stamp(attempt.nextFollowUpAt)}</p><p className="whitespace-pre-wrap">{attempt.notes || 'No notes'}</p></article>) : <p>No calls recorded.</p>}</section>
    <section className="panel p-5 space-y-3"><h2 className="font-semibold">Lead timeline ({lead.eventCount} events)</h2>{lead.events.map(event => <article className="border rounded-lg p-3" key={event.id}><p className="font-semibold">{label(event.action)} | {event.actor?.name || 'User unavailable'}</p><p className="text-sm text-slate-500">{stamp(event.createdAt)}</p><p className="whitespace-pre-wrap break-words text-sm">{displayValue(event.details)}</p></article>)}</section>
    <div className="flex items-center justify-between gap-3"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(v => v - 1)}>Previous history</Button><span>History page {page}</span><Button variant="secondary" disabled={page * 20 >= Math.max(lead.callCount, lead.eventCount)} onClick={() => setPage(v => v + 1)}>Next history</Button></div>
  </div>;
}
