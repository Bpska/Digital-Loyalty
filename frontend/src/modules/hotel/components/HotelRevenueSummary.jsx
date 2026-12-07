import { ArrowDownRight, ArrowUpRight, BedDouble, Coins, Percent, TrendingUp } from 'lucide-react';
const currency = value => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function HotelRevenueSummary({ data, loading, onInspect }) {
  const summary = data?.summary || {};
  const comparisonAvailable = summary.previousPeriodAvailable !== false;
  const items = [
    { title: 'Gross revenue', value: currency(summary.selectedRevenue), growth: summary.revGrowthPct, icon: Coins, tone: 'orange', detail: comparisonAvailable ? `Previous period: ${currency(summary.previousRevenue)}` : 'Collections for the selected dates', description: 'Payments collected in the selected period' },
    { title: 'Average daily rate (ADR)', value: currency(summary.adr), growth: summary.adrGrowthPct, icon: TrendingUp, tone: 'purple', detail: 'Room tariff / occupied room nights', description: 'Accommodation revenue before tax' },
    { title: 'RevPAR', value: currency(summary.revpar), growth: summary.revparGrowthPct, icon: BedDouble, tone: 'green', detail: 'Room tariff / available room nights', description: 'Revenue per available room' },
    { title: 'Occupancy rate', value: `${Number(summary.occupancyRate || 0)}%`, growth: summary.occupancyGrowthPct, icon: Percent, tone: 'blue', detail: `${summary.occupiedNights || 0} occupied / ${summary.availableNights || 0} available room nights`, description: 'Booked nights in the selected period' },
  ];
  return <div className="hotel-revenue-kpis">{items.map(item => { const Icon = item.icon; const down = Number(item.growth) < 0; const Arrow = down ? ArrowDownRight : ArrowUpRight; return <button type="button" className={`hotel-revenue-kpi tone-${item.tone}`} key={item.title} disabled={loading} onClick={() => onInspect(item.title)} title={item.description}>
    <span className="hotel-revenue-kpi-icon"><Icon size={20} /></span><span className="hotel-revenue-kpi-main"><span>{item.title}</span><strong>{loading ? '—' : item.value}</strong></span>
    {comparisonAvailable && <span className={`hotel-revenue-growth ${down ? 'is-down' : ''}`}><Arrow size={13} />{Number(item.growth || 0) > 0 ? '+' : ''}{Number(item.growth || 0)}%</span>}<small>{item.detail}</small>
  </button>; })}</div>;
}
