import React, { useState, useEffect } from 'react';
import { Coffee, QrCode, CheckCircle2, UtensilsCrossed, Sparkles } from 'lucide-react';

export default function CustomerDisplayPage() {
  const [orderData, setOrderData] = useState({
    cart: [],
    subtotal: 0,
    cgst: 0,
    sgst: 0,
    total: 0,
    orderMode: 'DINE_IN',
    table: 'T-04'
  });

  useEffect(() => {
    try {
      const channel = new BroadcastChannel('heylane_customer_display');
      channel.onmessage = (event) => {
        if (event.data?.type === 'CART_UPDATE') {
          setOrderData({
            cart: event.data.cart || [],
            subtotal: event.data.subtotal || 0,
            cgst: event.data.cgst || 0,
            sgst: event.data.sgst || 0,
            total: event.data.total || 0,
            orderMode: event.data.orderMode || 'DINE_IN',
            table: event.data.table || 'T-04'
          });
        }
      };
      return () => channel.close();
    } catch {}
  }, []);

  const upiUri = `upi://pay?pa=billing@heylane&pn=HeyLane+Cafe&am=${orderData.total.toFixed(2)}&cu=INR&tn=Table_${orderData.table}`;

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col font-sans select-none">
      {/* ── Top Bar ── */}
      <div className="h-16 px-8 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center text-orange-400">
            <Coffee className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-extrabold text-lg text-white">HeyLane Cafe & Lounge</h1>
            <p className="text-xs text-slate-400">Customer Display Terminal • Table {orderData.table}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-semibold text-emerald-400">Live Dual-Screen Synced</span>
        </div>
      </div>

      {/* ── Main Content: 2 Columns ── */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Column: Live Cart Items */}
        <div className="flex-1 p-8 overflow-y-auto border-r border-slate-800 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Your Order Items</h2>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-800 text-orange-400">
              {orderData.cart.length} Items Selected
            </span>
          </div>

          {orderData.cart.length === 0 ? (
            <div className="h-96 flex flex-col items-center justify-center text-center text-slate-600">
              <Sparkles className="w-16 h-16 mb-4 text-orange-500/40" />
              <h3 className="text-xl font-bold text-slate-300">Welcome to HeyLane Cafe</h3>
              <p className="text-sm text-slate-500 mt-1 max-w-sm">
                Your items will appear here in real-time as the barista prepares your bill.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {orderData.cart.map((item, index) => (
                <div
                  key={index}
                  className="bg-slate-900 border border-slate-800/80 rounded-2xl p-4 flex items-center justify-between"
                >
                  <div className="flex items-center gap-4">
                    <span className="w-8 h-8 rounded-xl bg-orange-500/20 text-orange-400 font-extrabold text-sm flex items-center justify-center">
                      {item.qty}x
                    </span>
                    <div>
                      <h4 className="font-bold text-base text-white">{item.name}</h4>
                      {item.modifiers && item.modifiers.length > 0 && (
                        <p className="text-xs text-orange-400 mt-0.5">
                          + {item.modifiers.map((m) => m.name).join(', ')}
                        </p>
                      )}
                    </div>
                  </div>

                  <span className="text-lg font-bold text-slate-100">
                    ₹{(item.unitPrice * item.qty).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Dynamic Bill & Instant UPI QR */}
        <div className="w-[450px] p-8 bg-slate-900 flex flex-col justify-between">
          <div className="space-y-5">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Payment & Tax Breakdown</h3>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
                <span>₹{orderData.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>CGST (2.5%)</span>
                <span>₹{orderData.cgst.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>SGST (2.5%)</span>
                <span>₹{orderData.sgst.toFixed(2)}</span>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-between items-baseline">
                <span className="text-base font-bold text-white">Total Amount</span>
                <span className="text-3xl font-black text-orange-400">₹{orderData.total.toFixed(2)}</span>
              </div>
            </div>

            {/* UPI QR Display Card */}
            {orderData.total > 0 && (
              <div className="mt-6 p-5 bg-slate-950 rounded-2xl border border-slate-800 text-center">
                <div className="w-48 h-48 bg-white rounded-xl mx-auto p-3 flex flex-col items-center justify-center text-slate-900 shadow-inner">
                  <QrCode className="w-32 h-32 text-slate-900" />
                  <span className="text-[10px] font-mono font-bold mt-1">₹{orderData.total.toFixed(2)}</span>
                </div>

                <div className="mt-3">
                  <p className="font-bold text-xs text-white">Scan with any UPI App to Pay</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Google Pay • PhonePe • Paytm • BHIM</p>
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-800 text-center text-xs text-slate-500">
            Thank you for dining with HeyLane • Powered by Nodedr OrderRestro POS
          </div>
        </div>
      </div>
    </div>
  );
}

