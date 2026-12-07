import CountBadge from '@/shared/components/ui/CountBadge';
import React, { useState, useEffect } from 'react';
import { Coffee, Sparkles } from 'lucide-react';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';

export default function CustomerDisplayPage() {
  const branchName = useMockSessionStore((state) => state.getActiveBranch()?.name);
  const [orderData, setOrderData] = useState({
    cart: [],
    subtotal: 0,
    orderMode: 'DINE_IN',
    table: ''
  });

  useEffect(() => {
    try {
      const channel = new BroadcastChannel('heylane_customer_display');
      channel.onmessage = (event) => {
        if (event.data?.type === 'CART_UPDATE') {
          setOrderData({
            cart: event.data.cart || [],
            subtotal: event.data.subtotal || 0,
            orderMode: event.data.orderMode || 'DINE_IN',
            table: event.data.table || ''
          });
        }
      };
      return () => channel.close();
    } catch {
      return undefined;
    }
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col font-sans select-none">
      {/* Top Bar */}
      <div className="h-16 px-8 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center text-orange-400">
            <Coffee className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-extrabold text-lg text-white">{branchName || 'Customer Display'}</h1>
            <p className="text-xs text-slate-400">
              Customer Display Terminal{orderData.table ? ` • ${orderData.table}` : ''}
            </p>
          </div>
        </div>
      </div>

      {/* Main Content: 2 Columns */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Column: Live Cart Items */}
        <div className="flex-1 p-8 overflow-y-auto border-r border-slate-800 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Your Order Items</h2>
            <CountBadge count={orderData.cart.length} className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-800 text-orange-400">
              {orderData.cart.length} Items Selected
            </CountBadge>
          </div>

          {orderData.cart.length === 0 ? (
            <div className="h-96 flex flex-col items-center justify-center text-center text-slate-600">
              <Sparkles className="w-16 h-16 mb-4 text-orange-500/40" />
              <h3 className="text-xl font-bold text-slate-300">Welcome</h3>
              <p className="text-sm text-slate-500 mt-1 max-w-sm">
                Your items will appear here in real-time as your order is entered at the counter.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {orderData.cart.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-900 border border-slate-800/80 rounded-2xl p-4 flex items-center justify-between"
                >
                  <div className="flex items-center gap-4">
                    <span className="w-8 h-8 rounded-xl bg-orange-500/20 text-orange-400 font-extrabold text-sm flex items-center justify-center">
                      {item.qty}x
                    </span>
                    <h4 className="font-bold text-base text-white">{item.name}</h4>
                  </div>

                  <span className="text-lg font-bold text-slate-100">₹{(item.price * item.qty).toFixed(2)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Bill */}
        <div className="w-[450px] p-8 bg-slate-900 flex flex-col justify-between">
          <div className="space-y-5">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Order Total</h3>

            <div className="pt-3 border-t border-slate-800 flex justify-between items-baseline">
              <span className="text-base font-bold text-white">Subtotal</span>
              <span className="text-3xl font-black text-orange-400">₹{orderData.subtotal.toFixed(2)}</span>
            </div>
            <p className="text-xs text-slate-500">Taxes are added on the final bill.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
