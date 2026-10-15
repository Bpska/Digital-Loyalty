import React from "react";
import { Printer, Download, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MoneyText } from "@/components/ui/MoneyText";
import { cn } from "@/lib/utils";

export function FolioReceiptPreview({
  invoiceNumber = "INV-2026-0081",
  merchantName = "Hotel Kalinga Residency",
  gstin = "21AAAAA0000A1Z5",
  guestName = "Rahul Patnaik",
  guestPhone = "+91 98450 11209",
  roomNumber = "302",
  stayPeriod = "11 Oct 2026 – 13 Oct 2026 (2 Nights)",
  items = [
    { desc: "Deluxe AC Room (2 Nights @ ₹3,200/night)", qty: 2, amount: 6400 },
    { desc: "Buffet Breakfast Charges", qty: 2, amount: 800 },
    { desc: "Laundry Service", qty: 1, amount: 350 },
  ],
  subtotal = 7550,
  cgst = 453, // 6%
  sgst = 453, // 6%
  discount = 500,
  grandTotal = 7956,
  paidAmount = 7956,
  paymentMethod = "UPI / Razorpay",
  onPrint,
  className,
}) {
  return (
    <div className={cn("bg-surface border border-border rounded-xl p-6 shadow-sm max-w-2xl mx-auto space-y-6 text-xs font-sans", className)}>
      {/* Receipt Action Bar */}
      <div className="flex items-center justify-between pb-4 border-b border-border">
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold text-sm text-foreground">Tax Invoice</span>
          <span className="font-mono text-xs px-2 py-0.5 rounded bg-surface-container font-semibold text-primary">
            {invoiceNumber}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={onPrint || (() => window.print())}
            className="h-8 px-3 text-xs gap-1.5 bg-primary text-white"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Receipt
          </Button>
        </div>
      </div>

      {/* Merchant & Customer Meta */}
      <div className="grid grid-cols-2 gap-4 pb-4 border-b border-border">
        <div className="space-y-1">
          <div className="font-display font-bold text-base text-foreground">{merchantName}</div>
          <div className="text-muted-foreground text-[11px] font-mono">GSTIN: {gstin}</div>
          <div className="text-muted-foreground text-[11px]">Bhubaneswar, Odisha · 751024</div>
        </div>

        <div className="space-y-1 text-right">
          <div className="font-bold text-foreground">{guestName}</div>
          <div className="text-muted-foreground text-[11px] font-mono">{guestPhone}</div>
          <div className="text-primary font-semibold text-[11px]">Room: {roomNumber}</div>
          <div className="text-muted-foreground text-[10px]">{stayPeriod}</div>
        </div>
      </div>

      {/* Itemized Grid */}
      <div className="space-y-2">
        <div className="grid grid-cols-12 font-semibold text-muted-foreground uppercase text-[10px] pb-1 border-b border-border">
          <span className="col-span-8">Description</span>
          <span className="col-span-2 text-center">Qty</span>
          <span className="col-span-2 text-right">Amount</span>
        </div>

        <div className="divide-y divide-border/40 font-mono">
          {items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-12 py-2 items-center">
              <span className="col-span-8 font-sans font-medium text-foreground">{item.desc}</span>
              <span className="col-span-2 text-center text-muted-foreground">{item.qty}</span>
              <span className="col-span-2 text-right font-semibold">
                <MoneyText amount={item.amount} />
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Totals & Tax Calculation */}
      <div className="pt-4 border-t border-border space-y-1.5 font-mono text-xs">
        <div className="flex justify-between text-muted-foreground">
          <span className="font-sans">Subtotal (Excl. Taxes)</span>
          <span><MoneyText amount={subtotal} /></span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-offer">
            <span className="font-sans">Voucher / Coupon Discount</span>
            <span>- <MoneyText amount={discount} /></span>
          </div>
        )}
        <div className="flex justify-between text-muted-foreground">
          <span className="font-sans">CGST (6%)</span>
          <span><MoneyText amount={cgst} /></span>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <span className="font-sans">SGST (6%)</span>
          <span><MoneyText amount={sgst} /></span>
        </div>
        <div className="flex justify-between pt-2 border-t border-border font-bold text-sm text-foreground">
          <span className="font-display font-bold text-base">Grand Total (Net Payable)</span>
          <span><MoneyText amount={grandTotal} className="text-primary text-base" /></span>
        </div>
      </div>

      {/* Payment Confirmation Footer */}
      <div className="p-3 rounded-lg bg-surface-container flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
          <CheckCircle2 className="w-4 h-4" />
          <span>Payment Verified ({paymentMethod})</span>
        </div>
        <div className="font-mono font-bold text-foreground">
          Paid: <MoneyText amount={paidAmount} />
        </div>
      </div>
    </div>
  );
}

export default FolioReceiptPreview;
