import { cn } from '@/lib/cn';

/**
 * The Konark Sun Temple chariot wheel, drawn from its geometry rather than traced or clip-art.
 *
 * Proportions follow the stone wheels (about 2.7 m across): a deep rim about 15% of the radius
 * with a beaded moulding, 8 broad spokes that flare towards the rim, each carrying a carved
 * medallion at mid-span, 8 slender spokes between them with a bead at the same radius, and a
 * layered hub around the axle. Ink hairlines on paper, 1.5 units in a 520-unit drawing (1.5px at
 * 520px), with the emerald hub as the only colour.
 *
 * Purely decorative: it is aria-hidden. Rotate the wrapper, not the drawing.
 */

const R_OUT = 252; // rim, outer edge
const R_MOULD = 244; // outer moulding
const R_BEAD = 236; // bead course
const R_BAND = 228; // inner band
const R_IN = 214; // rim, inner edge (spokes meet it here)
const R_MED = 132; // medallion ring (centre radius of the medallions)
const R_HUB = 58; // hub, outer edge
const R_HUB_BEAD = 51;
const R_HUB_IN = 44;

const MAJOR_HALF_HUB = 9; // broad spoke half-width at the hub
const MAJOR_HALF_RIM = 14; // … just before the flare
const MAJOR_FLARE = 19; // … where it meets the rim
const MINOR_HALF = 3.5; // slender spoke half-width

const f = (n: number) => Math.round(n * 100) / 100;

/** A point at radius r along a spoke at angle a, offset sideways by w */
function at(a: number, r: number, w = 0): [number, number] {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [f(r * c - w * s), f(r * s + w * c)];
}

function majorSpoke(a: number, inset = 0) {
  const h0 = MAJOR_HALF_HUB - inset;
  const h1 = MAJOR_HALF_RIM - inset;
  const hf = MAJOR_FLARE - inset;
  const r0 = R_HUB_IN + 6 + inset;
  const rFlare = R_IN - 24;
  const rEnd = R_IN - inset;
  const p = (r: number, w: number) => at(a, r, w).join(' ');
  return (
    `M ${p(r0, -h0)} L ${p(rFlare, -h1)} ` +
    `Q ${p(rEnd - 6, -h1)} ${p(rEnd, -hf)} ` +
    `L ${p(rEnd, hf)} ` +
    `Q ${p(rEnd - 6, h1)} ${p(rFlare, h1)} ` +
    `L ${p(r0, h0)} Z`
  );
}

function minorSpoke(a: number) {
  const p = (r: number, w: number) => at(a, r, w).join(' ');
  return `M ${p(R_HUB_IN + 6, -MINOR_HALF + 0.5)} L ${p(R_IN, -MINOR_HALF - 0.5)} L ${p(R_IN, MINOR_HALF + 0.5)} L ${p(R_HUB_IN + 6, MINOR_HALF - 0.5)} Z`;
}

/** One lens-shaped petal pointing up, from r0 to r1 */
function petal(r0: number, r1: number, w: number) {
  const m = (r0 + r1) / 2;
  return `M 0 ${-r0} C ${w} ${-m} ${w * 0.6} ${-r1 + 2} 0 ${-r1} C ${-w * 0.6} ${-r1 + 2} ${-w} ${-m} 0 ${-r0} Z`;
}

function ring(r: number, count: number, phase = 0) {
  return Array.from({ length: count }, (_, i) => at((i / count) * Math.PI * 2 + phase, r));
}

const TAU = Math.PI * 2;
const MAJOR = Array.from({ length: 8 }, (_, i) => (i / 8) * TAU - Math.PI / 2);
const MINOR = MAJOR.map((a) => a + TAU / 16);
const RIM_BEADS = ring(R_BEAD, 96);
const HUB_BEADS = ring(R_HUB_BEAD, 36);
const PETAL_8 = petal(6, 19, 7);
const PETAL_12 = petal(13, 32, 6.5);

function Medallion({ a }: { a: number }) {
  const [x, y] = at(a, R_MED);
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={27} />
      <circle r={22.5} />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={PETAL_8} transform={`rotate(${i * 45 + 22.5})`} />
      ))}
      <circle r={4.5} />
    </g>
  );
}

export function KonarkWheel({ className }: { className?: string }) {
  return (
    <svg
      viewBox="-260 -260 520 520"
      aria-hidden
      focusable="false"
      className={cn('block h-auto w-full', className)}
      fill="var(--color-paper)"
      stroke="var(--color-ink)"
      strokeWidth={1.5}
      strokeLinejoin="round"
    >
      {/* Rim: outer edge, moulding, bead course, band, inner edge */}
      <circle r={R_OUT} />
      <circle r={R_MOULD} />
      <circle r={R_BAND} />
      <circle r={R_IN} />
      <g>
        {RIM_BEADS.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={3} />
        ))}
      </g>
      {/* Where each broad spoke meets the rim, the band is carved with a boss */}
      {MAJOR.map((a, i) => {
        const [x, y] = at(a, (R_BAND + R_IN) / 2);
        return <circle key={i} cx={x} cy={y} r={5} />;
      })}

      {/* Slender spokes, each with a bead at the medallion radius and two smaller ones */}
      {MINOR.map((a, i) => (
        <g key={i}>
          <path d={minorSpoke(a)} />
          {(
            [
              [R_MED, 7.5],
              [R_MED - 40, 4.5],
              [R_MED + 42, 4.5],
            ] as const
          ).map(([r, size]) => {
            const [x, y] = at(a, r);
            return <circle key={r} cx={x} cy={y} r={size} />;
          })}
        </g>
      ))}

      {/* Broad spokes: outline and an incised inner line, flaring into the rim */}
      {MAJOR.map((a, i) => (
        <g key={i}>
          <path d={majorSpoke(a)} />
          <path d={majorSpoke(a, 4)} fill="none" />
          <Medallion a={a} />
        </g>
      ))}

      {/* Hub: beaded collar, a 12-petal carved boss, then the emerald axle cap */}
      <circle r={R_HUB} />
      <g>
        {HUB_BEADS.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={2.5} />
        ))}
      </g>
      <circle r={R_HUB_IN} />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={PETAL_12} transform={`rotate(${i * 30 + 15})`} />
      ))}
      <circle r={13} fill="var(--color-emerald)" />
      <circle r={5} />
    </svg>
  );
}
