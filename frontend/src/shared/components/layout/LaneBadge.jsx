import React from 'react';

/** A red count in the corner of an icon or button. Renders nothing at zero. */
export default function LaneBadge({ count, label }) {
  if (!count) return null;
  return (
    <span aria-label={`${count} ${label}`} className="pointer-events-none absolute -right-1.5 -top-1.5 grid h-[19px] min-w-[19px] place-items-center rounded-full bg-[#FF3B30] px-1 text-[11px] font-bold leading-none text-white shadow ring-2 ring-white">
      {count > 99 ? '99+' : count}
    </span>
  );
}
