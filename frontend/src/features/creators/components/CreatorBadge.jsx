import React from 'react';

/**
 * Status badge for Creator Referrals, Earnings, and Withdrawals
 */
export function CreatorBadge({ status }) {
  const isApproved = status === 'ACTIVE' || status === 'APPROVED' || status === 'PAID';
  return (
    <span
      className={`inline-block px-2 py-0.5 rounded-full font-bold text-[9px] border ${
        isApproved
          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
          : 'bg-orange-500/10 text-orange-400 border-orange-500/20'
      }`}
    >
      {status}
    </span>
  );
}

export default CreatorBadge;
