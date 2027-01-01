/**
 * Lane Chat threads and Lane Vibe reviews are stored inside branch metadata. They have their own
 * permission-checked endpoints, so they are never sent with, or written through, a branch record.
 */
const PRIVATE_KEYS = ['laneChat', 'vibeReviews'];

export function withoutPrivateKeys<T>(metadata: T): T {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) return metadata;
  return Object.fromEntries(Object.entries(metadata).filter(([key]) => !PRIVATE_KEYS.includes(key))) as T;
}

export function publicBranch<T extends { metadata?: unknown } | null | undefined>(branch: T): T {
  return branch && branch.metadata !== undefined ? { ...branch, metadata: withoutPrivateKeys(branch.metadata) } : branch;
}
