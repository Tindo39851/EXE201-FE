import { useEffect } from 'react';

let activeLockCount = 0;
let previousBodyOverflow = '';

/**
 * Prevents background page scrolling while a modal or lightbox is open.
 * Reference-counted so nested overlays restore the original overflow only
 * once every active overlay has closed or unmounted.
 */
export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked || typeof document === 'undefined') {
      return;
    }

    if (activeLockCount === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    activeLockCount += 1;

    return () => {
      activeLockCount = Math.max(0, activeLockCount - 1);
      if (activeLockCount === 0) {
        document.body.style.overflow = previousBodyOverflow;
      }
    };
  }, [locked]);
}
