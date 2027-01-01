import { countSuffix } from '@/shared/utils/countDisplay';
import React from 'react';
import { Award, CheckCircle2, Pencil, Save, X } from 'lucide-react';

const number = (value) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 4 }).format(Number(value ?? 0));

export default function SavedLoyaltyProgramCard({ program, editing, saving, onEdit, onCancel, formId }) {
  const config = program.config ?? {};
  const tiers = Array.isArray(config.tiers) ? config.tiers : [];
  const rewards = Array.isArray(config.rewards) ? config.rewards : [];
  const coupons = Array.isArray(config.coupons) ? config.coupons : [];
  const stamp = config.stampCard;
  const updatedAt = program.updatedAt ? new Date(program.updatedAt) : null;
  const savedAt = updatedAt && !Number.isNaN(updatedAt.getTime())
    ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Calcutta' }).format(updatedAt)
    : null;
  const values = [
    ['Points per ₹100 spent', number(Number(program.earnPointsPerRupee ?? 0) * 100)],
    ['Value of each point', `₹${number(program.redemptionValuePerPoint)}`],
    ['Minimum redemption', `${number(program.minRedeemPoints)} points`],
    ['Maximum bill discount', `${number(program.maxRedeemPercent)}%`],
    ['Points validity', program.pointsValidityDays == null ? 'No expiry' : `${number(program.pointsValidityDays)} days`],
    ['First bill of the day bonus', `${number(config.visitBonusPoints)} points`],
  ];

  return (
    <section aria-label="Saved loyalty configuration" className="overflow-hidden rounded-3xl border border-teal-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-teal-100 bg-teal-50/60 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
        <div className="flex min-w-0 items-start gap-3">
          <div className="rounded-2xl border border-teal-200 bg-white p-2.5 text-teal-700"><Award className="h-5 w-5" /></div>
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-2 text-xs font-bold text-teal-800">
              <CheckCircle2 className="h-4 w-4" />
              <span>Saved configuration</span>
              <span className="rounded-full border border-teal-200 bg-white px-2 py-0.5 text-[10px]">{program.isActive ? 'Active' : 'Inactive'}</span>
            </div>
            <h2 className="break-words text-lg font-black text-slate-900">{program.name}</h2>
            <p className="mt-1 text-xs text-slate-500">{savedAt ? `Last saved ${savedAt} IST` : 'Saved to your business account'}</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {editing ? <>
            <button type="button" disabled={saving} onClick={onCancel} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-50"><X className="h-3.5 w-3.5" />Cancel</button>
            <button type="submit" form={formId} disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-2 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-50"><Save className="h-3.5 w-3.5" />{saving ? 'Saving...' : 'Save Changes'}</button>
          </> : <button type="button" onClick={onEdit} className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-700"><Pencil className="h-3.5 w-3.5" />Update Configuration</button>}
        </div>
      </div>
      <div className="space-y-5 p-5 sm:p-6">
        {editing && <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">Edit the fields below, then save your changes. This box shows the last saved values.</p>}
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {values.map(([label, value]) => <div key={label} className="rounded-2xl border border-slate-100 bg-slate-50 p-3"><dt className="text-[11px] font-semibold text-slate-500">{label}</dt><dd className="mt-1 text-sm font-black text-slate-900">{value}</dd></div>)}
        </dl>
        <div className="rounded-2xl border border-slate-200 p-4 text-xs">
          <h3 className="font-bold text-slate-900">Digital stamp card <span className="ml-1 font-medium text-slate-500">{stamp?.enabled ? 'Enabled' : 'Disabled'}</span></h3>
          {stamp && <p className="mt-1.5 text-slate-600">{number(stamp.stampsRequired)} stamps required · Reward: {stamp.reward || 'Not configured'}{Number(stamp.rewardValue) > 0 ? ` (up to ₹${number(stamp.rewardValue)} off)` : ''} · one stamp {stamp.perBill ? 'per bill' : 'per day'}{Number(stamp.minBill) > 0 ? ` on bills of ₹${number(stamp.minBill)} or more` : ''}</p>}
        </div>
        <div className="space-y-2 text-xs">
          <h3 className="font-bold text-slate-900">Membership tiers {countSuffix(tiers.length)}</h3>
          {tiers.length ? tiers.map((tier, index) => <div key={index} className="rounded-xl border border-slate-200 p-3"><div className="flex flex-wrap justify-between gap-2 font-bold text-slate-800"><span>{tier.tier || tier.name}</span><span>{number(tier.threshold ?? tier.minPoints)} points {Number(config.tierPeriodDays ?? 365) ? `in ${number(config.tierPeriodDays ?? 365)} days` : 'in all'} · {number(tier.multiplier ?? 1)}× points</span></div>{tier.perks && <p className="mt-1 text-slate-500">{tier.perks}</p>}</div>) : <p className="text-slate-500">No membership tiers configured.</p>}
        </div>
        <div className="grid gap-3 text-xs sm:grid-cols-2">
          <details className="rounded-xl border border-slate-200 p-3"><summary className="cursor-pointer font-bold text-slate-800">Rewards {countSuffix(rewards.length)}</summary><ul className="mt-2 space-y-2 text-slate-600">{rewards.length ? rewards.map((reward) => <li key={reward.id}>{reward.title} · {number(reward.points)} points{reward.desc && <p className="mt-0.5 text-slate-500">{reward.desc}</p>}</li>) : <li>No rewards published.</li>}</ul></details>
          <details className="rounded-xl border border-slate-200 p-3"><summary className="cursor-pointer font-bold text-slate-800">Promo codes {countSuffix(coupons.length)}</summary><ul className="mt-2 space-y-2 text-slate-600">{coupons.length ? coupons.map((coupon) => <li key={coupon.id}><span className="font-bold">{coupon.code}</span> · {coupon.discountType === 'PERCENT' ? `${number(coupon.discountValue)}%` : `₹${number(coupon.discountValue)}`} off · {coupon.status === 'PAUSED' ? 'Paused' : 'Active'}<p className="mt-0.5 text-slate-500">Minimum spend ₹{number(coupon.minSpend)} · Expires {coupon.expiry || 'Never'}</p>{coupon.desc && <p className="mt-0.5 text-slate-500">{coupon.desc}</p>}</li>) : <li>No promo codes published.</li>}</ul></details>
        </div>
      </div>
    </section>
  );
}
