import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  Sun, 
  Moon, 
  Check, 
  AlertCircle, 
  Clock, 
  X, 
  Search, 
  ArrowUpRight, 
  ArrowDownRight, 
  Sparkles, 
  Tag, 
  Star, 
  ShieldCheck, 
  FileText, 
  Filter, 
  Download, 
  Plus, 
  ChevronRight,
  ArrowLeft
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function DesignSystemPage() {
  const [isDark, setIsDark] = useState(false);
  const [selectedTab, setSelectedTab] = useState("all");

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDark]);

  const formatINR = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(val);
  };

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-surface/80 backdrop-blur border-b border-border h-topbar flex items-center px-6 justify-between">
        <div className="flex items-center gap-4">
          <Link to="/dashboard/business" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-xs font-medium">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Dashboard
          </Link>
          <span className="text-border">|</span>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
            <h1 className="font-display font-bold text-sm tracking-tight">KLYRO Design System & Token Showcase</h1>
            <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-primary/10 text-primary font-semibold">
              v2.0 Desktop
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsDark(!isDark)}
            className="h-8 gap-2 text-xs border-border"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-loyalty" /> : <Moon className="w-3.5 h-3.5 text-primary" />}
            {isDark ? "Light Mode" : "Dark Mode"}
          </Button>
          <span className="text-xs font-mono text-muted-foreground px-2 py-1 rounded bg-muted">
            1440 × 900
          </span>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto p-8 space-y-12">
        {/* Intro Banner */}
        <section className="bg-surface rounded-xl p-6 border border-border shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-display font-bold text-foreground">
              Modern Utilitarian Corporate System
            </h2>
            <p className="text-sm text-muted-foreground max-w-3xl leading-relaxed">
              Tailored for high-frequency Indian commerce (cafés, dining, hotels, pharmacy, kirana retail). 
              Governed by strict design tokens: <strong>Primary Teal (#0F766E)</strong> for operational focus, 
              <strong> Loyalty Saffron (#F59E0B)</strong> for customer retention, and 
              <strong> Offer Coral (#E5484D)</strong> for deductions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-mono">
            <span className="px-2.5 py-1 rounded bg-surface-container border border-border">Plus Jakarta Sans</span>
            <span className="px-2.5 py-1 rounded bg-surface-container border border-border">Inter (tnum)</span>
            <span className="px-2.5 py-1 rounded bg-primary/10 text-primary font-semibold">44px Data Rows</span>
          </div>
        </section>

        {/* 1. Color Palette */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-display font-bold text-foreground flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary" />
              1. Color Tokens & Semantic Roles
            </h3>
            <span className="text-xs text-muted-foreground">styles/tokens.css</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {/* Primary Teal */}
            <div className="bg-surface rounded-xl p-4 border border-border space-y-3 shadow-xs">
              <div className="h-20 rounded-lg bg-primary flex items-end p-3 text-white">
                <span className="font-mono text-xs font-bold">#0F766E · Primary</span>
              </div>
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-foreground">Primary Brand Teal</p>
                <p className="text-muted-foreground text-[11px]">Navigation anchors, focus rings, primary action buttons.</p>
              </div>
              <div className="h-7 rounded bg-primary/10 flex items-center px-2.5 text-[11px] text-primary font-medium">
                Container: hsl(var(--primary-container))
              </div>
            </div>

            {/* Loyalty Saffron */}
            <div className="bg-surface rounded-xl p-4 border border-border space-y-3 shadow-xs">
              <div className="h-20 rounded-lg bg-loyalty flex items-end p-3 text-white">
                <span className="font-mono text-xs font-bold">#F59E0B · Loyalty</span>
              </div>
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-foreground">Loyalty Saffron</p>
                <p className="text-muted-foreground text-[11px]">Points balance, coins progress, stamp card unlocks.</p>
              </div>
              <div className="h-7 rounded bg-loyalty/15 flex items-center px-2.5 text-[11px] text-loyalty font-medium">
                Container: hsl(var(--loyalty-container))
              </div>
            </div>

            {/* Offer Coral */}
            <div className="bg-surface rounded-xl p-4 border border-border space-y-3 shadow-xs">
              <div className="h-20 rounded-lg bg-offer flex items-end p-3 text-white">
                <span className="font-mono text-xs font-bold">#E5484D · Offer</span>
              </div>
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-foreground">Offer Coral</p>
                <p className="text-muted-foreground text-[11px]">Promotions, markdowns, limited vouchers, bill cuts.</p>
              </div>
              <div className="h-7 rounded bg-offer/15 flex items-center px-2.5 text-[11px] text-offer font-medium">
                Container: hsl(var(--offer-container))
              </div>
            </div>

            {/* Base Canvas */}
            <div className="bg-surface rounded-xl p-4 border border-border space-y-3 shadow-xs">
              <div className="h-20 rounded-lg bg-background border border-border flex items-end p-3 text-foreground">
                <span className="font-mono text-xs font-bold">#F7F8FA · Canvas</span>
              </div>
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-foreground">Surface Canvas</p>
                <p className="text-muted-foreground text-[11px]">Foundational background under cards and split views.</p>
              </div>
              <div className="h-7 rounded bg-surface-container flex items-center px-2.5 text-[11px] text-foreground font-medium">
                Layer 2 Header: #F9FAFB
              </div>
            </div>
          </div>

          {/* Semantic Status Palette */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3 rounded-lg bg-success-container/40 border border-success/30 flex items-center justify-between text-xs">
              <span className="font-medium text-success-foreground">Success (#16A34A)</span>
              <Check className="w-4 h-4 text-success" />
            </div>
            <div className="p-3 rounded-lg bg-warning-container/40 border border-warning/30 flex items-center justify-between text-xs">
              <span className="font-medium text-warning-foreground">Warning (#D97706)</span>
              <Clock className="w-4 h-4 text-warning" />
            </div>
            <div className="p-3 rounded-lg bg-destructive-container/40 border border-destructive/30 flex items-center justify-between text-xs">
              <span className="font-medium text-destructive-foreground">Danger (#DC2626)</span>
              <AlertCircle className="w-4 h-4 text-destructive" />
            </div>
            <div className="p-3 rounded-lg bg-info-container/40 border border-info/30 flex items-center justify-between text-xs">
              <span className="font-medium text-info-foreground">Info (#2563EB)</span>
              <ShieldCheck className="w-4 h-4 text-info" />
            </div>
          </div>
        </section>

        {/* 2. Typography & Rupee Representation */}
        <section className="space-y-4">
          <h3 className="text-lg font-display font-bold text-foreground flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-loyalty" />
            2. Typography Hierarchy & Currency Treatment
          </h3>

          <div className="bg-surface rounded-xl p-6 border border-border space-y-6 shadow-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Type scale */}
              <div className="space-y-4">
                <div>
                  <span className="text-[11px] font-mono text-muted-foreground uppercase">headline-xl · Plus Jakarta Sans</span>
                  <p className="text-3xl font-display font-bold text-foreground tracking-tight">Executive Dashboard Today</p>
                </div>
                <div>
                  <span className="text-[11px] font-mono text-muted-foreground uppercase">headline-lg · Plus Jakarta Sans</span>
                  <p className="text-xl font-display font-semibold text-foreground">Room Assignment & Tape Chart</p>
                </div>
                <div>
                  <span className="text-[11px] font-mono text-muted-foreground uppercase">body-md · Inter</span>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Filter through live orders, modifier instructions, and kitchen tickets across multiple POS terminals.
                  </p>
                </div>
              </div>

              {/* Currency treatment */}
              <div className="bg-background rounded-lg p-5 border border-border space-y-4">
                <span className="text-xs font-semibold text-primary uppercase tracking-wide">
                  Indian Currency Formatting (`font-variant-numeric: tabular-nums`)
                </span>
                <div className="space-y-3 font-mono">
                  <div className="flex items-center justify-between py-1.5 border-b border-border/60">
                    <span className="text-xs text-muted-foreground font-sans">Net Daily Turnover</span>
                    <span className="text-lg font-bold text-foreground tabular-nums">{formatINR(1245600)}</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-border/60">
                    <span className="text-xs text-muted-foreground font-sans">GST 18% Output Tax</span>
                    <span className="text-sm font-semibold text-foreground tabular-nums">{formatINR(224208)}</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <span className="text-xs text-muted-foreground font-sans">Voucher Coupon Deduction</span>
                    <span className="text-sm font-semibold text-offer tabular-nums">- {formatINR(1500)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Interactive Buttons & Keyboard Hints */}
        <section className="space-y-4">
          <h3 className="text-lg font-display font-bold text-foreground flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-offer" />
            3. Buttons & Keyboard Shortcut Hints
          </h3>

          <div className="bg-surface rounded-xl p-6 border border-border space-y-6 shadow-xs">
            <div className="flex flex-wrap items-center gap-3">
              {/* Primary Teal */}
              <Button className="h-9 px-4 text-xs font-semibold bg-primary hover:bg-primary/90 text-white gap-2 shadow-xs">
                <span>Save Changes</span>
                <kbd className="px-1.5 py-0.5 text-[10px] bg-white/20 rounded font-mono">Enter</kbd>
              </Button>

              {/* Loyalty Saffron */}
              <Button className="h-9 px-4 text-xs font-semibold bg-loyalty hover:bg-loyalty/90 text-white gap-2 shadow-xs">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Issue Reward</span>
                <kbd className="px-1.5 py-0.5 text-[10px] bg-black/15 rounded font-mono">F7</kbd>
              </Button>

              {/* Offer Coral */}
              <Button className="h-9 px-4 text-xs font-semibold bg-offer hover:bg-offer/90 text-white gap-2 shadow-xs">
                <Tag className="w-3.5 h-3.5" />
                <span>Apply Voucher</span>
              </Button>

              {/* Outline */}
              <Button variant="outline" className="h-9 px-4 text-xs font-medium border-border gap-2">
                <span>Hold Bill</span>
                <kbd className="px-1.5 py-0.5 text-[10px] bg-muted border border-border rounded font-mono text-muted-foreground">F8</kbd>
              </Button>

              {/* Quick POS Pay */}
              <Button className="h-9 px-4 text-xs font-bold bg-success hover:bg-success/90 text-white gap-2 shadow-xs">
                <span>Pay & Settle</span>
                <kbd className="px-1.5 py-0.5 text-[10px] bg-white/20 rounded font-mono">F12</kbd>
              </Button>

              {/* Destructive */}
              <Button variant="destructive" className="h-9 px-4 text-xs font-semibold gap-2">
                <span>Void Receipt</span>
                <kbd className="px-1.5 py-0.5 text-[10px] bg-black/20 rounded font-mono">Esc</kbd>
              </Button>
            </div>
          </div>
        </section>

        {/* 4. Status Chips & Badges */}
        <section className="space-y-4">
          <h3 className="text-lg font-display font-bold text-foreground flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary" />
            4. Semantic Status Chips & Domain Tags
          </h3>

          <div className="bg-surface rounded-xl p-6 border border-border flex flex-wrap gap-3 shadow-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Active · Confirmed
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              Preparing · In Kitchen
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
              Checked-in · Room 204
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              Suspicious Check-in
            </span>

            {/* Loyalty Pill */}
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-loyalty/15 text-loyalty border border-loyalty/30">
              <Star className="w-3.5 h-3.5 fill-current" />
              1,250 BharatPoints
            </span>

            {/* Offer Pill */}
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-offer/15 text-offer border border-offer/30">
              <Tag className="w-3.5 h-3.5" />
              Flat 20% OFF (WELCOME20)
            </span>
          </div>
        </section>

        {/* 5. High-Density Data Table Demonstration */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-display font-bold text-foreground flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary" />
              5. High-Density Table Architecture (40px Header · 44px Row)
            </h3>
            <div className="flex items-center gap-2">
              <div className="relative w-64">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
                <Input placeholder="Filter by customer, bill..." className="h-8 pl-8 text-xs bg-surface" />
              </div>
              <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5">
                <Filter className="w-3 h-3" />
                Filters
              </Button>
            </div>
          </div>

          <div className="bg-surface rounded-xl border border-border overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-container border-b border-border text-muted-foreground uppercase font-semibold text-[11px] h-10">
                <tr>
                  <th className="px-4 w-12">
                    <input type="checkbox" className="rounded border-border text-primary focus:ring-primary" />
                  </th>
                  <th className="px-4">Order / Invoice ID</th>
                  <th className="px-4">Customer Name</th>
                  <th className="px-4">Vertical Module</th>
                  <th className="px-4">Status</th>
                  <th className="px-4 text-right">Items</th>
                  <th className="px-4 text-right">Gross Total</th>
                  <th className="px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 font-sans">
                {[
                  { id: "INV-2026-9041", name: "Rahul Patnaik", phone: "+91 98450 11209", mod: "Restaurant · Table T4", status: "Active", items: 4, amount: 2480 },
                  { id: "INV-2026-9042", name: "Sunita Mohanty", phone: "+91 94370 44810", mod: "Hotel · Deluxe 301", status: "Checked-in", items: 1, amount: 6500 },
                  { id: "INV-2026-9043", name: "Priyadarshi Das", phone: "+91 70081 22910", mod: "Pharmacy Billing", status: "Completed", items: 3, amount: 840 },
                  { id: "INV-2026-9044", name: "Ananya Mishra", phone: "+91 99371 88412", mod: "Fast Retail POS", status: "Active", items: 2, amount: 1250 },
                ].map((row, i) => (
                  <tr key={i} className="h-11 hover:bg-surface-container/60 transition-colors">
                    <td className="px-4">
                      <input type="checkbox" className="rounded border-border text-primary focus:ring-primary" />
                    </td>
                    <td className="px-4 font-mono font-semibold text-primary">{row.id}</td>
                    <td className="px-4">
                      <div className="font-medium text-foreground">{row.name}</div>
                      <div className="text-[10px] text-muted-foreground font-mono">{row.phone}</div>
                    </td>
                    <td className="px-4 text-muted-foreground">{row.mod}</td>
                    <td className="px-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 text-right tabular-nums text-muted-foreground">{row.items}</td>
                    <td className="px-4 text-right font-mono font-bold text-foreground tabular-nums">
                      {formatINR(row.amount)}
                    </td>
                    <td className="px-4 text-right">
                      <Button variant="ghost" size="sm" className="h-7 px-2 text-[11px] text-primary hover:text-primary">
                        View Folio
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
