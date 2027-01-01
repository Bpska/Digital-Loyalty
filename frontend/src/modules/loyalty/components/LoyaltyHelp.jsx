import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Info, X } from 'lucide-react';

// What each setting does, as the counter applies it (apps/api restaurant/cafe-loyalty.ts and stamp-offers.ts).
const HELP = [
  ['Points', [
    ['Programme name', 'The name your guests see.', '“Test Cafe Rewards Club”.'],
    ['Earned per ₹100', 'Points a guest gets for spending. Set by HeyLane.', 'At 10, a ₹500 bill earns 50 points.'],
    ['Value of a point', 'What one point is worth when spent.', 'At ₹0.25, 100 points take ₹25 off.'],
    ['Smallest redemption', 'The fewest points a guest can spend at once.', 'At 100, a guest with 80 points cannot use them yet.'],
    ['Most of a bill', 'The largest share of a bill that points can pay.', 'At 50%, points pay at most ₹100 of a ₹200 bill.'],
    ['Points last', 'Unused points expire after this many days.', 'At 365, points earned today end in a year.'],
    ['First bill of the day', 'Extra points on a guest’s first bill each day. 0 turns it off.', 'At 20, a morning coffee earns 20 more.'],
  ]],
  ['Stamp offer', [
    ['One offer at a time', 'A guest claims it in the app, then collects. Close it, or let it end, to start another.', 'A guest can still finish a card from the earlier offer.'],
    ['Stamps and reward', 'Each qualifying paid bill gives a stamp. The reward goes on the bill that fills the card.', '6 stamps → free coffee on the 6th visit.'],
    ['How many can claim', 'Stops new claims once this many guests have a card.', 'At 100, the 101st guest cannot claim.'],
    ['Last date to claim', 'Nobody new can claim after it. You can only move it later.', 'Ends 31 Jan; extend to 15 Feb.'],
    ['Days to fill', 'Counted from the day a guest claims. Unfilled cards then expire. A full, unused card gets 30 more days.', 'At 60, a card claimed 1 Jan ends 2 Mar.'],
    ['Smallest bill and once a day', 'Which bills earn a stamp.', 'At ₹150, a ₹90 tea earns none.'],
  ]],
  ['Tiers', [
    ['Points needed', 'Guests reach a tier by the points they earn in the period you pick.', 'Gold at 1,000 points in 12 months.'],
    ['Earns ×', 'Members of the tier earn faster.', 'At 1.5×, a ₹500 bill earns 75 points, not 50.'],
    ['Perks', 'A note shown to the cashier. Nothing is taken off by itself.', '“Free cookie”.'],
  ]],
  ['Other pages', [
    ['VIP members', 'Passes earned by guests who spend more.', 'Spend ₹5,000 and get a discount pass.'],
    ['Rewards', 'A list of gifts you offer. It is not yet applied at checkout.', 'A free muffin.'],
    ['Promo codes', 'Codes guests quote for a discount.', 'WELCOME10 for 10% off.'],
    ['Check-in QR', 'A code guests scan at your counter to check in.', 'A stand beside the till.'],
  ]],
];

export default function LoyaltyHelp() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button type="button" aria-label="What these settings mean" title="What these settings mean" onClick={() => setOpen(true)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-slate-300 bg-white text-slate-700 hover:bg-slate-100">
        <Info className="h-5 w-5" />
      </button>
      {open && createPortal(
        <div role="dialog" aria-modal="true" aria-label="What these settings mean" className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 p-3" onClick={() => setOpen(false)}>
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-2xl shadow-2xl" style={{ backgroundColor: '#fff' }} onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-2.5">
              <div>
                <h2 className="text-sm font-black text-slate-900">What these settings mean</h2>
                <p className="text-[11px] text-slate-500">Points and stamps go to guests whose mobile number has a HeyLane account.</p>
              </div>
              <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="grid h-9 w-9 !min-h-0 shrink-0 place-items-center rounded-full hover:bg-slate-100"><X className="h-4 w-4" /></button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:columns-2 sm:gap-6">
              {HELP.map(([section, rows]) => (
                <section key={section} className="mb-3">
                  <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-400">{section}</h3>
                  <dl className="space-y-2">
                    {rows.map(([name, what, example]) => (
                      <div key={name} className="break-inside-avoid">
                        <dt className="text-xs font-extrabold text-slate-900">{name}</dt>
                        <dd className="text-xs text-slate-600">{what}</dd>
                        <dd className="text-[11px] font-semibold text-emerald-700">Example: {example}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
