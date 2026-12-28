import {
  compareRows as staticCompareRows,
  pricingNote as staticPricingNote,
  proBadge,
  proDelta,
  upgradeStrip as staticUpgradeStrip,
  type CompareCell,
  type CompareRow,
  type Plan,
  type PlanItem,
} from '@/content/plans';
import { publicApiUrl } from './site';

export type PublicPricingApiPlan = {
  id: string;
  code: string;
  name: string;
  priceMonthly: number;
  priceYearly: number;
  annual: number;
  goal?: string;
  audience?: string;
  cta?: string;
  badge?: string;
  highlighted?: boolean;
  sacCode?: string;
  summarySubtitle?: string;
  highlightNote?: string;
  sortOrder?: number;
  features?: string[];
  limits?: Record<string, unknown>;
};

export type PublicPricingApiResponse = {
  currency: string;
  gstEnabled?: boolean;
  defaultGstRate?: number;
  sellerName?: string;
  landing?: {
    eyebrow?: string;
    headline?: string;
    subheadline?: string;
    pricingNote?: string;
    gstDisclosure?: string;
    comparison?: Array<{
      feature: string;
      base?: boolean;
      growth?: boolean;
      pro?: boolean;
    }>;
  };
  plans?: PublicPricingApiPlan[];
};

export type DynamicPricingState = {
  plans: Plan[];
  compareRows: CompareRow[];
  title: string;
  pricingNote: string;
  upgradeStrip: string;
  empty?: boolean;
};

const PRIVATE_HOST = /^(localhost|127\.0\.0\.1|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i;

export function resolvePublicApiBase(): string {
  if (publicApiUrl) return publicApiUrl;
  if (typeof window === 'undefined') return '';
  const { protocol, hostname } = window.location;
  if (PRIVATE_HOST.test(hostname)) {
    return `${protocol}//${hostname}:4000`;
  }
  if (hostname === 'heylane.in' || hostname.endsWith('.heylane.in')) {
    return 'https://api.heylane.in';
  }
  return '';
}

function parsePlanFeature(raw: string): PlanItem {
  const m = /^(.*?)\s*\(([^)]+×)\)\s*$/.exec(raw.trim());
  if (m?.[1] && m[2]) {
    return { text: m[1].trim(), multiplier: m[2].trim() };
  }
  return { text: raw.trim() };
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

function computePerDay(annual: number): string {
  return `About ${formatInr(Math.max(1, Math.round(annual / 365)))} a day`;
}

export function mapPublicPricingToView(
  payload: PublicPricingApiResponse,
  defaultTitle: string,
): DynamicPricingState {
  const apiPlans = Array.isArray(payload.plans) ? payload.plans : [];
  if (apiPlans.length === 0) {
    return {
      plans: [],
      compareRows: [],
      title: payload.landing?.headline?.trim() || defaultTitle,
      pricingNote: payload.landing?.pricingNote?.trim() || staticPricingNote,
      upgradeStrip: '',
      empty: true,
    };
  }

  const sorted = [...apiPlans].sort(
    (a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0) || Number(a.annual ?? 0) - Number(b.annual ?? 0),
  );

  const rawMapped: Plan[] = sorted.map((p) => {
    const codeLower = String(p.code || p.id).trim().toLowerCase();
    const limits = p.limits && typeof p.limits === 'object' ? p.limits : {};
    const annual = Number(p.priceYearly ?? p.annual ?? Number(p.priceMonthly || 0) * 12);
    const isCustom =
      Boolean(limits.customPricing) || (codeLower === 'custom' && annual <= 0);
    const priceValue = isCustom ? null : annual;
    const summarySubtitle = String(p.summarySubtitle ?? limits.summarySubtitle ?? '').trim();
    const highlightNote = String(p.highlightNote ?? limits.highlightNote ?? limits.delta ?? '').trim();
    const includesRaw = typeof limits.includes === 'string' ? limits.includes.trim() : '';
    const features = Array.isArray(p.features)
      ? p.features.map((f) => String(f).trim()).filter(Boolean)
      : [];
    const featured = Boolean(p.highlighted ?? limits.highlighted);
    const badge = String(p.badge || limits.badge || '').trim();

    return {
      id: codeLower,
      apiId: p.id,
      code: p.code,
      name: p.name,
      positioning: String(p.goal || p.audience || limits.goal || limits.audience || '').trim() || p.name,
      price: isCustom ? 'Let’s talk' : formatInr(annual),
      priceValue,
      perDay: isCustom
        ? summarySubtitle || 'Priced for your needs'
        : summarySubtitle || computePerDay(annual),
      ...(includesRaw ? { includes: includesRaw } : {}),
      items: features.map(parsePlanFeature),
      cta: String(p.cta ?? limits.cta ?? `Choose ${p.name}`).trim(),
      featured,
      badge: badge || (featured ? proBadge : ''),
      delta: highlightNote || null,
    };
  });

  // Ensure at most one featured delta calculation from the preceding non-featured paid plan
  const featuredIndex = rawMapped.findIndex((p) => p.featured);
  let upgradeStrip = staticUpgradeStrip;
  let title = defaultTitle;
  const feat = featuredIndex >= 0 ? rawMapped[featuredIndex] : undefined;

  if (feat) {
    let prevPaid: Plan | undefined;
    for (let i = featuredIndex - 1; i >= 0; i--) {
      const candidate = rawMapped[i];
      if (candidate && !candidate.featured && candidate.priceValue !== null) {
        prevPaid = candidate;
        break;
      }
    }
    if (!prevPaid) {
      const paidOthers = rawMapped.filter((p) => !p.featured && p.priceValue !== null);
      prevPaid = paidOthers[paidOthers.length - 1];
    }

    if (feat.priceValue !== null) {
      const perDayNum = Math.max(1, Math.round(feat.priceValue / 365));
      title = `${feat.name} works out to about ₹${perDayNum.toLocaleString('en-IN')} a day`;

      if (prevPaid?.priceValue !== null && prevPaid?.priceValue !== undefined) {
        const diff = feat.priceValue - prevPaid.priceValue;
        const shortPrev = prevPaid.name.replace(/^Lane\s+/i, '');
        if (diff > 0) {
          if (feat.id === 'pro' && prevPaid.id === 'growth' && diff === 1101) {
            upgradeStrip = staticUpgradeStrip;
          } else {
            const highlights = feat.items
              .slice(0, 4)
              .map((item) => (item.multiplier ? `${item.text} (${item.multiplier})` : item.text))
              .join(', ');
            upgradeStrip = `${shortPrev} to ${feat.name.replace(/^Lane\s+/i, '')} is only ${formatInr(diff)} more a year.${highlights ? ` Includes ${highlights}.` : ''}`;
          }
        }
      }
    }
  }

  // Build comparison rows dynamically across all returned plans
  const isDefaultFour =
    rawMapped.length === 4 &&
    ['base', 'growth', 'pro', 'custom'].every((id) => rawMapped.some((p) => p.id === id));

  let rows: CompareRow[];
  if (isDefaultFour) {
    // Keep the exact curated comparison matrix with live prices and live features reflected
    const byId = Object.fromEntries(rawMapped.map((p) => [p.id, p]));
    rows = staticCompareRows.map((row, idx) => {
      if (idx === 0) {
        return {
          label: row.label,
          cells: Object.fromEntries(rawMapped.map((p) => [p.id, p.price])),
        };
      }
      return {
        label: row.label,
        cells: Object.fromEntries(
          rawMapped.map((p) => [p.id, row.cells[p.id as keyof typeof row.cells] ?? Boolean(byId[p.id])]),
        ),
      };
    });
    // Include any newly added custom feature lines that are not already represented
    const knownLower = new Set(rows.map((r) => r.label.toLowerCase()));
    for (const plan of rawMapped) {
      for (const item of plan.items) {
        const lower = item.text.toLowerCase();
        const covered =
          knownLower.has(lower) ||
          [...knownLower].some((k) => lower.includes(k) || k.includes(lower));
        if (!covered) {
          knownLower.add(lower);
          const cells: Record<string, CompareCell> = {};
          for (const col of rawMapped) {
            const match = col.items.find((ci) => ci.text.toLowerCase() === lower);
            cells[col.id] = match
              ? match.multiplier
                ? `${match.text} (${match.multiplier})`
                : true
              : col.id === 'custom'
                ? 'Your choice'
                : false;
          }
          rows.push({ label: item.text, cells });
        }
      }
    }
  } else {
    rows = [
      {
        label: 'Price per year',
        cells: Object.fromEntries(rawMapped.map((p) => [p.id, p.price])),
      },
    ];
    const seen = new Map<string, string>();
    for (const plan of rawMapped) {
      for (const item of plan.items) {
        const key = item.text.toLowerCase();
        if (!seen.has(key)) seen.set(key, item.text);
      }
    }
    // Track cumulative inheritance across sorted plans when `includes` references a prior plan
    const inheritedById = new Map<string, Set<string>>();
    for (let i = 0; i < rawMapped.length; i++) {
      const plan = rawMapped[i];
      if (!plan) continue;
      const owned = new Set(plan.items.map((it) => it.text.toLowerCase()));
      const prevPlan = i > 0 ? rawMapped[i - 1] : undefined;
      if (prevPlan && plan.includes && /everything in/i.test(plan.includes)) {
        for (const prevFeat of inheritedById.get(prevPlan.id) ?? []) {
          owned.add(prevFeat);
        }
      }
      inheritedById.set(plan.id, owned);
    }

    for (const [key, label] of seen.entries()) {
      const cells: Record<string, CompareCell> = {};
      for (const plan of rawMapped) {
        const direct = plan.items.find((it) => it.text.toLowerCase() === key);
        if (direct?.multiplier) {
          cells[plan.id] = `${direct.text} (${direct.multiplier})`;
        } else if (inheritedById.get(plan.id)?.has(key)) {
          cells[plan.id] = true;
        } else {
          cells[plan.id] = plan.priceValue === null ? 'Your choice' : false;
        }
      }
      rows.push({ label, cells });
    }
  }

  const landingNote = payload.landing?.pricingNote?.trim();

  return {
    plans: rawMapped,
    compareRows: rows,
    title,
    pricingNote: landingNote || staticPricingNote,
    upgradeStrip,
  };
}

export async function fetchPublicPricing(
  defaultTitle: string,
  signal?: AbortSignal,
): Promise<DynamicPricingState | null> {
  const base = resolvePublicApiBase();
  if (!base) return null;
  const res = await fetch(`${base}/api/v1/public/pricing`, {
    method: 'GET',
    cache: 'no-store',
    signal,
  });
  if (!res.ok) return null;
  const json = (await res.json()) as PublicPricingApiResponse;
  return mapPublicPricingToView(json, defaultTitle);
}
