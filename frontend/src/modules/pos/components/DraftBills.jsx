import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';
import { tenantStorageKey } from '@/shared/api/tenantStorage';

/** Bills left at checkout without payment. The server removes each one a day after its last change. */
export default function DraftBills() {
  const navigate = useNavigate();
  const [drafts, setDrafts] = useState([]);
  const [failed, setFailed] = useState('');

  useEffect(() => {
    let active = true;
    restaurantApi.getBillDrafts()
      .then((res) => { const list = res?.data ?? res; if (active && Array.isArray(list)) setDrafts(list); })
      .catch(() => { if (active) setFailed('Draft bills could not be loaded.'); });
    return () => { active = false; };
  }, []);

  const resume = (draft) => {
    localStorage.setItem(tenantStorageKey('heylane_pending_bill'), JSON.stringify(draft.payload));
    navigate(`/pos/bill?tableId=${encodeURIComponent(draft.payload.tableId)}`);
  };

  const discard = async (draft) => {
    try {
      await restaurantApi.removeBillDraft(draft.checkoutId);
      setDrafts((list) => list.filter((entry) => entry.checkoutId !== draft.checkoutId));
      setFailed('');
    } catch { setFailed('The draft could not be removed. Try again.'); }
  };

  if (!drafts.length && !failed) return null;
  return (
    <section aria-label="Draft bills" className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3">
      <h2 className="text-sm font-extrabold text-slate-900">Drafts ({drafts.length})</h2>
      <p className="text-[11px] text-slate-500">Not paid yet. Removed automatically after 24 hours.</p>
      {failed && <p role="alert" className="mt-1 text-xs font-bold text-rose-700">{failed}</p>}
      <ul className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {drafts.map((draft) => {
          const { payload } = draft;
          const count = payload.items?.reduce((sum, item) => sum + Number(item.qty || 0), 0) ?? 0;
          return (
            <li key={draft.checkoutId} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-extrabold text-slate-900">{payload.tableName || 'Takeaway'}{payload.customerName ? ` · ${payload.customerName}` : ''}</p>
                <p className="text-[11px] text-slate-500">{count} item{count === 1 ? '' : 's'} · {new Date(draft.updatedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>
              </div>
              <button type="button" onClick={() => resume(draft)} className="h-9 shrink-0 rounded-lg bg-slate-900 px-3 text-xs font-bold text-white">Resume</button>
              <button type="button" aria-label={`Delete draft for ${payload.tableName || 'Takeaway'}`} onClick={() => discard(draft)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
