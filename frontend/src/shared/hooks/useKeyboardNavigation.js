import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Registers application-wide keyboard shortcuts:
 * - Alt+H: navigate to home/dashboard
 * - Alt+/: focus the first visible search input or open the command palette
 * - Escape: blur active form input when no modal dialog handles it
 */
export function useGlobalKeyboardShortcuts() {
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.defaultPrevented) return;
      const target = event.target;
      const tag = target?.tagName?.toLowerCase();
      const isEditable = tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable;

      if (event.altKey && !event.ctrlKey && !event.metaKey) {
        if (event.key.toLowerCase() === 'h') {
          event.preventDefault();
          navigate('/');
          return;
        }
        if (event.key === '/') {
          event.preventDefault();
          window.dispatchEvent(new CustomEvent('open-command-palette'));
          const searchInput = document.querySelector(
            'input[type="search"], input[placeholder*="Search" i], input[aria-label*="Search" i]'
          );
          if (searchInput && typeof searchInput.focus === 'function') {
            searchInput.focus();
          }
          return;
        }
      }

      if (event.key === 'Escape' && isEditable) {
        const openDialog = document.querySelector('dialog[open]');
        if (!openDialog && typeof target.blur === 'function') {
          target.blur();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);
}

/**
 * Roving tabindex keyboard navigation helper for vertical/horizontal menus and lists.
 */
export function useRovingTabIndex(length, onSelect) {
  const [activeIndex, setActiveIndex] = useState(0);

  const onKeyDown = useCallback(
    (event) => {
      if (!length) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        event.preventDefault();
        setActiveIndex((prev) => (prev + 1) % length);
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        event.preventDefault();
        setActiveIndex((prev) => (prev - 1 + length) % length);
      } else if (event.key === 'Home') {
        event.preventDefault();
        setActiveIndex(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        setActiveIndex(length - 1);
      } else if ((event.key === 'Enter' || event.key === ' ') && typeof onSelect === 'function') {
        event.preventDefault();
        onSelect(activeIndex);
      }
    },
    [length, activeIndex, onSelect]
  );

  return { activeIndex, setActiveIndex, onKeyDown };
}
