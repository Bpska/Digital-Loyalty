'use client';

/**
 * At most two demos run at once (docs/08-DIRECTION-V2.md → Motion v2, Performance).
 * Every Stage registers here with how much of it is in view and whether it wants to play
 * (in view ≥ 40%, not hovered, not paused by the visitor, tab visible). The two most visible
 * wanting stages play; the rest hold their current frame.
 */
type Entry = { ratio: number; wants: boolean; order: number; set: (run: boolean) => void };

const entries = new Map<symbol, Entry>();
let order = 0;
let scheduled = false;

export const MAX_RUNNING = 2;

function flush() {
  scheduled = false;
  const ranked = [...entries.values()].filter((e) => e.wants).sort((a, b) => b.ratio - a.ratio || a.order - b.order);
  const run = new Set(ranked.slice(0, MAX_RUNNING));
  for (const e of entries.values()) e.set(run.has(e));
}

function schedule() {
  if (scheduled) return;
  scheduled = true;
  queueMicrotask(flush);
}

export function registerStage(set: (run: boolean) => void) {
  const id = Symbol('stage');
  entries.set(id, { ratio: 0, wants: false, order: order++, set });
  return {
    update(ratio: number, wants: boolean) {
      const e = entries.get(id);
      if (!e) return;
      e.ratio = ratio;
      e.wants = wants;
      schedule();
    },
    dispose() {
      entries.delete(id);
      schedule();
    },
  };
}
