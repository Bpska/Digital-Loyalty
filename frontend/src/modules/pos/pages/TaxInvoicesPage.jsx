import React, { useState, useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Building,
  CheckCircle2,
  ReceiptIndianRupee as Receipt,
  Percent,
  Server,
  Info
} from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { posApi } from '@/modules/pos/api/posApi';

const REGISTRATION_LABELS = {
  REGULAR: 'Regular GST',
  COMPOSITION: 'Composition Scheme',
  UNREGISTERED: 'Unregistered'
};

const readOnlyField =
  'w-full h-9 px-3 flex items-center bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-medium';

export default function TaxInvoicesMasterPage() {
  const user = useAuthStore((state) => state.user);
  const hasProfileTax = /SALON|SPA|BEAUTY|PARLOUR|CAF[EÉ]|COFFEE|RESTAURANT|HOTEL|STAY|RESORT|LODGE/i.test(user?.business?.category || user?.businessCategory || '');
  const [setup, setSetup] = useState(null);
  const [taxRates, setTaxRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (hasProfileTax) return;
    let cancelled = false;
    async function load() {
      try {
        const [setupRes, catalogueSetup] = await Promise.all([
          posApi.getSetupStatus(),
          posApi.getCatalogueSetup()
        ]);
        if (cancelled) return;
        setSetup(setupRes);
        setTaxRates(Array.isArray(catalogueSetup?.taxRates) ? catalogueSetup.taxRates : []);
      } catch (err) {
        if (!cancelled) setError(err?.message || 'Could not load tax configuration.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [hasProfileTax]);

  const taxProfile = setup?.taxProfile;
  const gstin = taxProfile?.gstin || setup?.business?.gstin;
  const terminal = setup?.terminal;

  if (hasProfileTax) return <Navigate to="/settings/business?section=tax" replace />;

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider bg-teal-500/10 text-teal-400 px-2 py-0.5 rounded border border-teal-500/20">
          Compliance & Fiscal Books
        </span>
        <h1 className="mt-1 text-xl lg:text-2xl font-bold text-slate-900 dark:text-white">
          Tax Configuration & Invoice Numbering
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          GST profile, invoice numbering and tax rates currently applied to your billing terminals.
        </p>
      </div>

      {loading && <p className="text-xs text-slate-500">Loading tax configuration...</p>}
      {error && (
        <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">{error}</p>
      )}

      {!loading && !error && (
        <div className="flex items-start gap-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-600 dark:text-slate-300">
          <Info className="w-4 h-4 text-teal-500 shrink-0 mt-0.5" />
          <span>
            This page is read-only. To change your GST profile or branch address, re-run{' '}
            <Link to="/setup" className="font-bold text-teal-600 hover:text-teal-500">business setup</Link>.
          </span>
        </div>
      )}

      {!loading && !error && (
        <div className="space-y-6 max-w-4xl">
          {/* Section 1: GST Identification */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Building className="w-4 h-4 text-teal-500" />
                  <span>1. GST Identification & Legal Profile</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Statutory tax profile applied to POS terminals.
                </p>
              </div>

              {taxProfile ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold border border-emerald-500/20">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Profile configured</span>
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-700 text-[11px] font-bold border border-amber-500/20">
                  No tax profile yet
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Business Name
                </label>
                <div className={readOnlyField}>{setup?.business?.name || '-'}</div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  GSTIN Number
                </label>
                <div className={`${readOnlyField} font-mono font-bold uppercase`}>{gstin || 'Not provided'}</div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Tax Registration Category
                </label>
                <div className={readOnlyField}>
                  {taxProfile ? REGISTRATION_LABELS[taxProfile.registration] || taxProfile.registration : '-'}
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  State of Registration (POS Default)
                </label>
                <div className={`${readOnlyField} gap-2`}>
                  <span className="font-mono font-bold">{taxProfile?.stateCode || '-'}</span>
                  <span>{setup?.branch?.state || ''}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: Invoice Series */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Receipt className="w-4 h-4 text-teal-500" />
                <span>2. Invoice Series & Numbering</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Invoice numbers are issued by the server per terminal as PREFIX/FINANCIAL-YEAR/SEQUENCE.
              </p>
            </div>

            {terminal ? (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 border-b border-slate-200 dark:border-slate-800 font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">Terminal</th>
                      <th className="py-2.5 px-3">Branch</th>
                      <th className="py-2.5 px-3">Prefix</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    <tr>
                      <td className="py-2.5 px-3 font-sans font-semibold text-slate-900 dark:text-white">{terminal.name}</td>
                      <td className="py-2.5 px-3 font-sans text-slate-500">{setup?.branch?.name || '-'}</td>
                      <td className="py-2.5 px-3 font-bold text-teal-600 dark:text-teal-400">{terminal.invoiceSeriesPrefix}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No billing terminal yet. Complete business setup to create one.</p>
            )}
          </section>

          {/* Section 3: Tax Rates */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Percent className="w-4 h-4 text-teal-500" />
              <span>3. Tax Slabs & GST Matrix</span>
            </h3>

            {taxRates.length === 0 ? (
              <p className="text-xs text-slate-500">No tax rates are configured.</p>
            ) : (
              <div className="space-y-2">
                {taxRates.map((slab) => (
                  <div
                    key={slab.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                  >
                    <span className="w-12 h-10 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-300 font-bold font-mono text-sm flex items-center justify-center border border-teal-500/20">
                      {Number(slab.rate)}%
                    </span>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">{slab.name}</div>
                      {(Number(slab.cess) > 0 || slab.isExempt) && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {[slab.isExempt && 'Exempt', Number(slab.cess) > 0 && `Cess ${Number(slab.cess)}%`].filter(Boolean).join(' / ')}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Section 4: E-Invoicing */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-teal-500" />
              <span>4. E-Invoicing & NIC Portal</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              E-invoicing (IRN generation) and receipt template settings are not available yet.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
