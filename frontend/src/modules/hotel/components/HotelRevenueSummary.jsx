import { ArrowDownRight, ArrowUpRight, BedDouble, Clock, Coins, Percent, TrendingUp } from 'lucide-react';
const currency = value => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function HotelRevenueSummary({ data, loading, onInspect }) {
  const summary = data?.summary || {};
  const comparisonAvailable = summary.previousPeriodAvailable !== false;
  const hasOccupiedNights = Number(summary.occupiedNights || 0) > 0;
  const hasAvailableNights = Number(summary.availableNights || 0) > 0;
  const periodLabel = data?.period?.startDate && data?.period?.endDate ? `${data.period.startDate} to ${data.period.endDate}` : null;
  const items = [
    { title: 'Gross revenue', value: currency(summary.selectedRevenue), growth: summary.revGrowthPct, icon: Coins, tone: 'orange', detail: comparisonAvailable ? `Previous period: ${currency(summary.previousRevenue)}` : (periodLabel ? `Collections (${periodLabel})` : 'Collections for the selected dates'), description: 'Payments collected in the selected period' },
    { title: 'Average daily rate (ADR)', value: hasOccupiedNights ? currency(summary.adr) : 'Unavailable', growth: hasOccupiedNights ? summary.adrGrowthPct : null, icon: TrendingUp, tone: 'purple', detail: hasOccupiedNights ? 'Room tariff / occupied room nights' : 'Requires at least 1 occupied room night', description: 'Accommodation revenue before tax' },
    { title: 'RevPAR', value: hasAvailableNights ? currency(summary.revpar) : 'Unavailable', growth: hasAvailableNights ? summary.revparGrowthPct : null, icon: BedDouble, tone: 'green', detail: hasAvailableNights ? 'Room tariff / available room nights' : 'Requires configured room inventory', description: 'Revenue per available room' },
    { title: 'Occupancy rate', value: `${Number(summary.occupancyRate || 0)}%`, growth: summary.occupancyGrowthPct, icon: Percent, tone: 'blue', detail: `${summary.occupiedNights || 0} occupied / ${summary.availableNights || 0} available room nights`, description: 'Booked nights in the selected period' },
  ];
  return <><div className="hotel-revenue-kpis">{items.map(item => { const Icon = item.icon; const down = Number(item.growth) < 0; const Arrow = down ? ArrowDownRight : ArrowUpRight; return <button type="button" className={`hotel-revenue-kpi tone-${item.tone}`} key={item.title} disabled={loading} onClick={() => onInspect(item.title)} title={item.description}>
    <span className="hotel-revenue-kpi-icon"><Icon size={20} /></span><span className="hotel-revenue-kpi-main"><span>{item.title}</span><strong>{loading ? '—' : item.value}</strong></span>
    {comparisonAvailable && item.growth !== null && <span className={`hotel-revenue-growth ${down ? 'is-down' : ''}`}><Arrow size={13} />{Number(item.growth || 0) > 0 ? '+' : ''}{Number(item.growth || 0)}%</span>}<small>{item.detail}</small>
  </button>; })}</div>
  {summary.hourlyBookings != null && <div className="hotel-revenue-kpi tone-blue" aria-busy={loading}>
    <span className="hotel-revenue-kpi-icon"><Clock size={20} /></span><span className="hotel-revenue-kpi-main"><span>Hourly room revenue</span><strong>{loading ? '…' : currency(summary.hourlyRoomRevenue)}</strong></span>
    <small>{summary.hourlyBookings} bookings · {summary.hourlyRoomHours} room hours</small>
  </div>}</>;
}
