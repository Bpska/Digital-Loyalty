import React, { useEffect, useMemo, useState } from 'react';
import { Barcode, Minus, Plus, Printer, Search, ShoppingCart, Trash2, Wifi, WifiOff } from 'lucide-react';
import { api } from '../../../../../../lib/api';
import { Button } from '../../../../../../components/ui/button';
import { Input } from '../../../../../../components/ui/input';
import { pendingOfflineSales, queueOfflineSale, syncOfflineSales } from '../../../../../../lib/offlineSales';

const money = (value) => `₹${Number(value || 0).toFixed(2)}`;
const unwrap = (response) => response?.data ?? response ?? [];

export default function CounterBillingPage() {
  const [items, setItems] = useState([]);
  const [setup, setSetup] = useState({ terminals: [] });
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [terminalId, setTerminalId] = useState('');
  const [placeOfSupply, setPlaceOfSupply] = useState('29');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  const [pending, setPending] = useState(pendingOfflineSales());

  useEffect(() => {
    Promise.all([api.get('/business/catalogue/items'), api.get('/business/catalogue/setup')])
      .then(([itemResult, setupResult]) => {
        const nextItems = unwrap(itemResult);
        const nextSetup = unwrap(setupResult);
        setItems(Array.isArray(nextItems) ? nextItems : []);
        setSetup(nextSetup || { terminals: [] });
        setTerminalId(nextSetup?.terminals?.[0]?.id || '');
      })
      .catch((error) => setMessage(error?.message || 'Unable to load billing setup'));
  }, []);
  useEffect(()=>{const sync=async()=>{setOnline(navigator.onLine);if(navigator.onLine){const result=await syncOfflineSales();setPending(result.pending);if(result.synced)setMessage(result.synced+' offline sale(s) synchronized.')}};window.addEventListener('online',sync);window.addEventListener('offline',sync);sync();return()=>{window.removeEventListener('online',sync);window.removeEventListener('offline',sync)}},[]);

  const filtered = useMemo(() => items.filter((item) => {
    const text = `${item.name} ${item.variants?.map((variant) => `${variant.sku} ${variant.barcode || ''}`).join(' ')}`.toLowerCase();
    return text.includes(query.toLowerCase());
  }), [items, query]);
  const total = cart.reduce((sum, line) => sum + Number(line.unitPrice) * Number(line.quantity), 0);

  const add = (item) => {
    const variant = item.variants?.[0];
    if (!variant) return;
    const price = variant.prices?.[0]?.price ?? item.mrp;
    if (price == null) return setMessage(`Set a price for ${item.name} before billing.`);
    setCart((current) => {
      const found = current.find((line) => line.variantId === variant.id);
      return found ? current.map((line) => line.variantId === variant.id ? { ...line, quantity: String(Number(line.quantity) + 1) } : line) : [...current, { variantId: variant.id, unitId: item.baseUnit.id, name: item.name, sku: variant.sku, quantity: '1', unitPrice: String(price), discount: '0' }];
    });
    setQuery('');
  };
  const changeQty = (variantId, delta) => setCart((current) => current.map((line) => line.variantId === variantId ? { ...line, quantity: String(Math.max(0.001, Number(line.quantity) + delta)) } : line));

  const finalize = async () => {
    const terminal = setup.terminals?.find((entry) => entry.id === terminalId);
    if (!terminal || cart.length === 0) return setMessage('Select a terminal and add at least one item.');
    setBusy(true); setMessage('');
    try {
      const key = crypto.randomUUID();
      const payload={ branchId: terminal.branchId, terminalId, channel: 'COUNTER', placeOfSupply, lines: cart.map(({ name, sku, ...line }) => line), payments: [{ method: paymentMethod, amount: total.toFixed(2) }] };
      if(!navigator.onLine){if(!['CASH','CREDIT'].includes(paymentMethod))throw new Error('Only cash or credit sales can be queued offline.');queueOfflineSale(payload,key);setPending(pendingOfflineSales());setMessage('Sale queued safely. It is not a tax invoice until synchronized.');setCart([]);return;}
      const result = await api.post('/business/sales/finalize', payload, { headers: { 'Idempotency-Key': key } });
      const invoice = unwrap(result);
      setMessage(`Invoice ${invoice.docNo} finalized for ${money(invoice.grandTotal)}.`);
      setCart([]);
    } catch (error) { setMessage(error?.message || 'Invoice could not be finalized.'); }
    finally { setBusy(false); }
  };

  return <div className="min-h-[calc(100vh-80px)] bg-slate-50 p-4 lg:p-6">
    <div className="mx-auto grid max-w-7xl gap-4 lg:grid-cols-[1fr_420px]">
      <section className="rounded-2xl border bg-white p-4 shadow-sm">
        <div className="mb-4 flex items-center justify-between"><div><h1 className="text-xl font-bold text-slate-900">Counter Billing</h1><p className="text-xs text-slate-500">Barcode-ready retail invoice</p></div><Barcode className="h-7 w-7 text-orange-500" /></div>
        <div className="relative mb-4"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><Input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && filtered[0]) add(filtered[0]); }} placeholder="Scan barcode or search name / SKU" className="h-11 pl-10" /></div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{filtered.slice(0, 30).map((item) => <button key={item.id} onClick={() => add(item)} className="rounded-xl border p-3 text-left hover:border-orange-400 hover:bg-orange-50"><div className="font-semibold text-slate-800">{item.name}</div><div className="mt-1 text-xs text-slate-500">{item.variants?.[0]?.sku}</div><div className="mt-2 font-bold text-orange-600">{money(item.variants?.[0]?.prices?.[0]?.price ?? item.mrp)}</div></button>)}</div>
      </section>
      <aside className="flex flex-col rounded-2xl border bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2"><ShoppingCart className="h-5 w-5 text-orange-500" /><h2 className="font-bold">Current bill</h2><span className="ml-auto flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs">{online?<Wifi className="h-3 w-3 text-emerald-600"/>:<WifiOff className="h-3 w-3 text-red-500"/>}{pending?pending+' pending':online?'Online':'Offline'}</span></div>
        <div className="min-h-40 flex-1 space-y-2 overflow-auto">{cart.length === 0 && <div className="py-16 text-center text-sm text-slate-400">Scan or select an item</div>}{cart.map((line) => <div key={line.variantId} className="rounded-xl border p-3"><div className="flex justify-between"><div><div className="font-medium">{line.name}</div><div className="text-xs text-slate-400">{line.sku}</div></div><button onClick={() => setCart((current) => current.filter((entry) => entry.variantId !== line.variantId))}><Trash2 className="h-4 w-4 text-red-400" /></button></div><div className="mt-2 flex items-center justify-between"><div className="flex items-center gap-2"><button onClick={() => changeQty(line.variantId, -1)}><Minus className="h-4 w-4" /></button><Input value={line.quantity} onChange={(event) => setCart((current) => current.map((entry) => entry.variantId === line.variantId ? { ...entry, quantity: event.target.value } : entry))} className="h-8 w-20 text-center" /><button onClick={() => changeQty(line.variantId, 1)}><Plus className="h-4 w-4" /></button></div><strong>{money(Number(line.unitPrice) * Number(line.quantity))}</strong></div></div>)}</div>
        <div className="mt-4 space-y-3 border-t pt-4"><div className="grid grid-cols-2 gap-2"><select value={terminalId} onChange={(event) => setTerminalId(event.target.value)} className="h-10 rounded-md border px-2 text-sm"><option value="">Select terminal</option>{setup.terminals?.map((terminal) => <option key={terminal.id} value={terminal.id}>{terminal.name}</option>)}</select><Input value={placeOfSupply} onChange={(event) => setPlaceOfSupply(event.target.value)} maxLength={2} placeholder="State code" /></div><select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)} className="h-10 w-full rounded-md border px-2 text-sm">{['CASH','UPI','CARD','WALLET','CREDIT'].map((method) => <option key={method}>{method}</option>)}</select><div className="flex justify-between text-xl font-black"><span>Total</span><span>{money(total)}</span></div>{message && <div className="rounded-lg bg-slate-100 p-2 text-xs text-slate-700">{message}</div>}<Button onClick={finalize} disabled={busy || !cart.length} className="h-12 w-full bg-orange-500 font-bold hover:bg-orange-600"><Printer className="mr-2 h-4 w-4" />{busy ? 'Finalizing…' : 'Finalize & Print'}</Button></div>
      </aside>
    </div>
  </div>;
}

