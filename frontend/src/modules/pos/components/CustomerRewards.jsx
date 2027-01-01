import React, { useEffect, useState } from 'react';
import { Award, Coffee, Coins, Crown } from 'lucide-react';
import { safeErrorMessage } from '@/core/api/httpClient';
import { createSecureId } from '@/shared/utils/secureId';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';
import { vipPassApi } from '@/modules/loyalty/api/vipPassApi';

const rupees = (value) => `₹${Number(value || 0).toFixed(2)}`;
const action = 'min-h-10 shrink-0 rounded-xl border px-3 text-xs font-extrabold disabled:opacity-50';
const chosen = 'border-emerald-700 bg-emerald-700 text-white';
const idle = 'border-[#DFC8B0] bg-white text-[#4A200D]';

/** What the guest with this mobile number can use on this bill. */
export default function CustomerRewards({ phone, billAmount, redeemPoints, onRedeemPoints, stampClaimId, onStampClaim, onVipApplied }) {
  const [info, setInfo] = useState(null);
  const [failed, setFailed] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [idLast4, setIdLast4] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const digits = String(phone || '').replace(/\D/g, '').slice(-10);

  useEffect(() => {
    setInfo(null); setFailed(''); setNotice(''); setVerifying(false); setIdLast4('');
    onRedeemPoints(0); onStampClaim('');
    if (digits.length !== 10) return undefined;
    let current = true;
    const timer = setTimeout(() => {
      restaurantApi.loyaltyCustomer(digits)
        .then((response) => { if (current) setInfo(response?.data ?? response); })
        .catch((error) => { if (current) setFailed(safeErrorMessage(error, 'Could not load this guest’s rewards.')); });
    }, 300);
    return () => { current = false; clearTimeout(timer); };
  }, [digits]);

  if (digits.length !== 10) return null;
  if (failed) return <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-800">{failed}</p>;
  if (!info) return <p className="text-xs text-[#7D6252]">Checking rewards…</p>;
  if (!info.found) return <p className="rounded-xl bg-[#FAF3EB] p-3 text-xs text-[#6F5444]">No HeyLane account for this number yet. Points and stamps start once they sign up.</p>;

  const { points, tier, stampCards = [], vipPass } = info;
  // The server checks this again; it only decides how many points the button offers.
  const usable = points && points.valuePerPoint > 0
    ? Math.min(points.balance, Math.floor(((billAmount || 0) * points.maxPercent) / 100 / points.valuePerPoint))
    : 0;
  const canRedeem = points && usable >= points.minRedeem && usable > 0;

  const applyVip = async () => {
    setBusy(true); setNotice('');
    try {
      await vipPassApi.redeemPass({ passNumber: vipPass.passNumber, billAmount, staffConfirmedIdentity: true, ...(vipPass.requireOtp ? { idLast4 } : {}) }, createSecureId());
      setVerifying(false);
      setNotice('VIP discount added to this bill.');
      onVipApplied();
    } catch (error) {
      setNotice(safeErrorMessage(error, 'Could not apply the VIP pass.'));
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-2 rounded-2xl border border-[#EAD7C4] bg-[#FAF3EB]/70 p-3" aria-label="Guest rewards">
      <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-[#3B1A0B]">
        <span>{info.name || 'Guest'}</span>
        {tier && <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-amber-900"><Award className="h-3.5 w-3.5" />{tier.name}{tier.perks ? ` · ${tier.perks}` : ''}</span>}
      </div>

      {points && (
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2 text-xs text-[#5A3419]">
            <Coins className="h-4 w-4 shrink-0 text-amber-700" />
            <span><strong>{points.balance}</strong> points ({rupees(points.worth)}){!canRedeem && points.balance > 0 ? ` · needs at least ${points.minRedeem}, up to ${points.maxPercent}% of the bill` : ''}</span>
          </span>
          {(canRedeem || redeemPoints > 0) && (
            <button type="button" aria-pressed={redeemPoints > 0} onClick={() => onRedeemPoints(redeemPoints > 0 ? 0 : usable)} className={`${action} ${redeemPoints > 0 ? chosen : idle}`}>
              {redeemPoints > 0 ? `Using ${redeemPoints} · undo` : `Use ${usable}`}
            </button>
          )}
        </div>
      )}

      {stampCards.map((card) => {
        const chosenCard = stampClaimId === card.claimId;
        return (
          <div key={card.claimId} className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2 text-xs text-[#5A3419]">
              <Coffee className="h-4 w-4 shrink-0 text-amber-800" />
              <span><strong>{card.have}/{card.need}</strong> stamps · {card.title} · {card.rewardType === 'ITEM' ? `free ${card.reward}` : card.reward}</span>
            </span>
            {card.ready && (
              <button type="button" aria-pressed={chosenCard} onClick={() => onStampClaim(chosenCard ? '' : card.claimId)} className={`${action} ${chosenCard ? chosen : idle}`}>
                {chosenCard ? 'Reward added · undo' : card.rewardType === 'ITEM' ? `Give free ${card.reward}` : `Give ${card.rewardType === 'PERCENT' ? `${card.rewardValue}%` : rupees(card.rewardValue)} off`}
              </button>
            )}
          </div>
        );
      })}
      {stampClaimId && stampCards.find((card) => card.claimId === stampClaimId)?.rewardType === 'ITEM' && <p className="text-xs font-bold text-emerald-800">Hand over the free item. The card is marked claimed when this bill is paid.</p>}

      {vipPass && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2 text-xs text-[#5A3419]">
              <Crown className="h-4 w-4 shrink-0 text-amber-600" />
              <span><strong>{vipPass.passName}</strong> · {vipPass.discountType === 'FLAT' ? rupees(vipPass.discountValue) : `${vipPass.discountValue}%`} off{vipPass.visitsLeft === null ? '' : ` · ${vipPass.visitsLeft} visits left`}</span>
            </span>
            {!verifying && <button type="button" onClick={() => setVerifying(true)} className={`${action} ${idle}`}>Apply VIP</button>}
          </div>
          {verifying && (
            <div className="space-y-2 rounded-xl border border-[#DFC8B0] bg-white p-2.5">
              <p className="text-xs text-[#5A3419]">Check that this guest is the pass holder{vipPass.requireOtp ? ' and enter the last 4 digits of their ID' : ''}.</p>
              <div className="flex flex-wrap gap-2">
                {vipPass.requireOtp && <input aria-label="Last 4 digits of the guest's ID" inputMode="numeric" maxLength={4} value={idLast4} onChange={(event) => setIdLast4(event.target.value.replace(/\D/g, ''))} className="h-10 w-24 rounded-xl border border-[#E6D5C4] px-3 text-sm" placeholder="1234" />}
                <button type="button" disabled={busy || !billAmount || (vipPass.requireOtp && idLast4.length !== 4)} onClick={applyVip} className={`${action} ${chosen}`}>{busy ? 'Checking…' : 'Yes, it is them'}</button>
                <button type="button" onClick={() => setVerifying(false)} className={`${action} ${idle}`}>Cancel</button>
              </div>
            </div>
          )}
        </div>
      )}
      {notice && <p role="status" className="text-xs font-bold text-emerald-800">{notice}</p>}
    </div>
  );
}
