import React from 'react';
import { Award, Coins, Stamp } from 'lucide-react';
import { Card, Tile } from './Grouped';

const number = (value) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 4 }).format(Number(value ?? 0));

/** The saved rules read at a glance: points first, then stamps and tiers side by side. */
export default function SavedLoyaltyProgramCard({ program }) {
  const config = program.config ?? {};
  const tiers = Array.isArray(config.tiers) ? config.tiers : [];
  const stamp = config.stampCard;
  const period = Number(config.tierPeriodDays ?? 365);

  return (
    <div aria-label="Saved loyalty configuration" className="space-y-3">
      <Card icon={Coins} tint="amber" title="Points">
        <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Tile label="Earned per ₹100" value={number(Number(program.earnPointsPerRupee ?? 0) * 100)} />
          <Tile label="Value of a point" value={`₹${number(program.redemptionValuePerPoint)}`} />
          <Tile label="Smallest redemption" value={number(program.minRedeemPoints)} />
          <Tile label="Most of a bill" value={`${number(program.maxRedeemPercent)}%`} />
          <Tile label="Points last" value={program.pointsValidityDays == null ? 'No expiry' : `${number(program.pointsValidityDays)} days`} />
          <Tile label="First bill of the day" value={`+${number(config.visitBonusPoints)}`} />
        </dl>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        <Card icon={Stamp} tint="indigo" title="Stamp card" note={stamp?.enabled ? 'On' : 'Off'}>
          {stamp?.enabled && (
            <p className="mt-3 text-sm font-black text-slate-900">
              {number(stamp.stampsRequired)} stamps → {stamp.reward || 'no reward set'}
              <span className="mt-0.5 block text-[11px] font-semibold text-slate-500">
                {Number(stamp.rewardValue) > 0 ? `Up to ₹${number(stamp.rewardValue)} · ` : ''}one stamp {stamp.perBill ? 'per bill' : 'per day'}{Number(stamp.minBill) > 0 ? ` · bills over ₹${number(stamp.minBill)}` : ''}
              </span>
            </p>
          )}
        </Card>

        <Card icon={Award} tint="teal" title="Tiers" note={tiers.length ? (period ? `Last ${number(period)} days` : 'Never drop') : 'None set'}>
          {tiers.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {tiers.map((tier, index) => (
                <li key={index} className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="min-w-0 truncate font-black text-slate-900">{tier.tier || tier.name}{tier.perks && <span className="ml-1.5 font-medium text-slate-500">{tier.perks}</span>}</span>
                  <span className="shrink-0 font-bold text-slate-600">{number(tier.threshold ?? tier.minPoints)} pts · {number(tier.multiplier ?? 1)}×</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
