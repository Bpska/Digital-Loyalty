import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/**
 * Zero-dependency virtualized list component for large datasets.
 * Supports keyboard navigation (ArrowUp/ArrowDown/Home/End) and scroll restoration.
 */
export function VirtualList({
  items = [],
  itemHeight = 56,
  height = 480,
  overscan = 5,
  renderItem,
  getItemKey,
  emptyState = null,
  storageKey = null,
  className = '',
  ariaLabel = 'Items list',
}) {
  const containerRef = useRef(null);
  const rafRef = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [focusedIndex, setFocusedIndex] = useState(0);

  // Restore saved scroll position if storageKey is provided
  useEffect(() => {
    if (!storageKey || typeof window === 'undefined') return;
    const saved = Number(sessionStorage.getItem(`vscroll:${storageKey}`) || 0);
    if (Number.isFinite(saved) && saved > 0 && containerRef.current) {
      containerRef.current.scrollTop = saved;
      setScrollTop(saved);
    }
  }, [storageKey]);

  const numericHeight = typeof height === 'number' ? height : 480;
  const totalHeight = items.length * itemHeight;

  const { startIndex, endIndex, offsetY } = useMemo(() => {
    const start = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const visibleCount = Math.ceil(numericHeight / itemHeight) + overscan * 2;
    const end = Math.min(items.length, start + visibleCount);
    return {
      startIndex: start,
      endIndex: end,
      offsetY: start * itemHeight,
    };
  }, [scrollTop, itemHeight, numericHeight, overscan, items.length]);

  const handleScroll = useCallback(
    (event) => {
      const nextTop = event.currentTarget.scrollTop;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        setScrollTop(nextTop);
        if (storageKey && typeof window !== 'undefined') {
          try {
            sessionStorage.setItem(`vscroll:${storageKey}`, String(Math.round(nextTop)));
          } catch {
            // Ignore storage quota errors
          }
        }
      });
    },
    [storageKey]
  );

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  const scrollToIndex = useCallback(
    (index) => {
      const clamped = Math.max(0, Math.min(items.length - 1, index));
      setFocusedIndex(clamped);
      const container = containerRef.current;
      if (!container) return;
      const itemTop = clamped * itemHeight;
      const itemBottom = itemTop + itemHeight;
      if (itemTop < container.scrollTop) {
        container.scrollTop = itemTop;
      } else if (itemBottom > container.scrollTop + container.clientHeight) {
        container.scrollTop = itemBottom - container.clientHeight;
      }
    },
    [items.length, itemHeight]
  );

  const handleKeyDown = useCallback(
    (event) => {
      if (!items.length) return;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        scrollToIndex(focusedIndex + 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        scrollToIndex(focusedIndex - 1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        scrollToIndex(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        scrollToIndex(items.length - 1);
      }
    },
    [items.length, focusedIndex, scrollToIndex]
  );

  if (!items.length) {
    return emptyState;
  }

  const visibleItems = items.slice(startIndex, endIndex);

  return (
    <div
      ref={containerRef}
      role="list"
      tabIndex={0}
      aria-label={ariaLabel}
      onScroll={handleScroll}
      onKeyDown={handleKeyDown}
      className={`relative overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg ${className}`}
      style={{ height: typeof height === 'number' ? `${height}px` : height }}
    >
      <div style={{ height: `${totalHeight}px`, position: 'relative' }}>
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            transform: `translateY(${offsetY}px)`,
          }}
        >
          {visibleItems.map((item, idx) => {
            const actualIndex = startIndex + idx;
            const key = getItemKey ? getItemKey(item, actualIndex) : actualIndex;
            return (
              <div
                key={key}
                role="listitem"
                aria-selected={actualIndex === focusedIndex}
                data-virtual-index={actualIndex}
                style={{ height: `${itemHeight}px` }}
                onFocus={() => setFocusedIndex(actualIndex)}
              >
                {renderItem(item, actualIndex)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default VirtualList;
