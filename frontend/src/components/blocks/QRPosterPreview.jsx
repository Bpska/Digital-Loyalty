import React from "react";
import { QrCode, Download, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function QRPosterPreview({
  businessName = "Masala Brew Café",
  tagline = "Scan & Earn Instant Loyalty Perks",
  qrValue = "https://loyalty.logisaar.in/checkin/br_01",
  branchName = "Bhubaneswar Branch",
  primaryColor = "#0F766E",
  accentColor = "#F59E0B",
  onDownload,
  className,
}) {
  return (
    <div className={cn("flex flex-col items-center gap-4", className)}>
      {/* Visual Standee Card */}
      <div
        className="w-80 rounded-2xl p-6 text-center shadow-lg border relative overflow-hidden bg-white text-slate-900"
        style={{ borderColor: primaryColor }}
      >
        {/* Top Decorative Arc */}
        <div
          className="absolute -top-16 -left-16 w-32 h-32 rounded-full opacity-10"
          style={{ backgroundColor: primaryColor }}
        />
        <div
          className="absolute -top-16 -right-16 w-32 h-32 rounded-full opacity-10"
          style={{ backgroundColor: accentColor }}
        />

        {/* Brand Header */}
        <div className="relative z-10 space-y-1">
          <div
            className="inline-block px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-white"
            style={{ backgroundColor: primaryColor }}
          >
            Digital Loyalty Card
          </div>
          <h2 className="font-display font-bold text-xl text-slate-900 mt-2">
            {businessName}
          </h2>
          <p className="text-xs text-slate-500 font-medium">{tagline}</p>
        </div>

        {/* QR Code Center Frame */}
        <div className="my-6 p-4 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 inline-block">
          <div className="w-40 h-40 bg-white rounded-lg p-2 shadow-inner flex items-center justify-center">
            <QrCode className="w-36 h-36" style={{ color: primaryColor }} />
          </div>
        </div>

        {/* Instructions */}
        <div className="space-y-1 text-xs">
          <p className="font-semibold text-slate-800">
            Open camera or Google Lens to Scan
          </p>
          <p className="text-[11px] text-slate-500">
            {branchName} · Instant Stamp & Coins
          </p>
        </div>
      </div>

      {/* Action */}
      <Button
        onClick={onDownload}
        size="sm"
        className="h-9 px-4 text-xs font-semibold bg-primary hover:bg-primary/90 text-white gap-2 shadow-xs"
      >
        <Download className="w-3.5 h-3.5" />
        Download Printable PDF
      </Button>
    </div>
  );
}

export default QRPosterPreview;
