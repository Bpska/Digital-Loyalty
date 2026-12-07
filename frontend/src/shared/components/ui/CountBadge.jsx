import { hasVisibleCount } from '@/shared/utils/countDisplay';

export default function CountBadge({ count, children, ...props }) {
  if (!hasVisibleCount(count)) return null;
  return <span {...props}>{children ?? count}</span>;
}
