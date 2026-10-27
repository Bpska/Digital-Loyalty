/**
 * HeyLane Super Admin Design System Tokens
 * Source: Stitch Project 5162410898591061438 ("HeyLane Super Admin Panel")
 * Aesthetic Persona: Mission Control Precision — High-Density Enterprise Cockpit
 */

export const HeyLaneTokens = {
  colors: {
    primaryTeal: '#0F766E', // Platform infrastructure & core actions
    secondaryAmber: '#F59E0B', // Overrides, rewards, pending audits
    tertiarySky: '#0284C7', // Telemetry & external API integrations
    canvasBase: '#F8FAFC', // Slate 50 background
    surfaceCard: '#FFFFFF', // Clean elevated surface
    hairlineBorder: '#E2E8F0', // Hairline 1px border
    borderHover: '#CBD5E1', // Hover state border
    textHeadings: '#0F172A', // Slate 900
    textSecondary: '#475569', // Slate 600
    textMuted: '#94A3B8', // Slate 400
    statusSuccess: '#16A34A', // Healthy/Active
    statusWarning: '#D97706', // Pending/Audit
    statusDanger: '#DC2626', // Suspended/Destructive
  },
  typography: {
    displayFont: 'Plus Jakarta Sans, Inter, sans-serif',
    bodyFont: 'Inter, system-ui, sans-serif',
    monoFont: 'JetBrains Mono, ui-monospace, monospace',
  },
  radii: {
    sm: '0.25rem', // 4px (inputs, table cells)
    card: '0.5rem', // 8px (cards, drawers, modals)
    pill: '9999px', // categorical chips
  },
  shadows: {
    card: '0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.04)',
    popover: '0 4px 6px -1px rgba(15, 23, 42, 0.08), 0 2px 4px -2px rgba(15, 23, 42, 0.04)',
    drawer: '-8px 0 24px -4px rgba(15, 23, 42, 0.12)',
    modal: '0 20px 25px -5px rgba(15, 23, 42, 0.16)',
  },
};
