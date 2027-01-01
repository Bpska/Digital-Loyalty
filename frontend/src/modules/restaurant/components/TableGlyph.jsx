import React from 'react';

/** A top view of a table with one chair per seat (up to 12), coloured by the current text colour. */
export default function TableGlyph({ seats = 4, className = 'h-14 w-14' }) {
  const chairs = Math.min(Math.max(1, Number(seats) || 4), 12);
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {Array.from({ length: chairs }, (_, index) => (
        <rect key={index} x="26" y="3" width="12" height="9" rx="4" fill="currentColor" transform={`rotate(${(360 / chairs) * index} 32 32)`} />
      ))}
      <circle cx="32" cy="32" r="17" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2.5" />
      <text x="32" y="37" textAnchor="middle" fontSize="14" fontWeight="800" fill="currentColor">{seats}</text>
    </svg>
  );
}
