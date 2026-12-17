// Remember broken URLs across owner-page navigation, with bounded memory.
export function createBranchImageFailures(limit = 100) {
  const failures = new Set();
  return {
    has: url => failures.has(url),
    add(url) {
      if (!url) return;
      failures.add(url);
      if (failures.size > limit) failures.delete(failures.values().next().value);
    },
  };
}
export const branchImageFailures = createBranchImageFailures();
