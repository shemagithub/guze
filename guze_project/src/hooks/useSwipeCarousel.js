import { useRef, useCallback, useMemo } from 'react';

const SWIPE_PX = 36;

/**
 * Touch + mouse/pointer swipe handlers for image carousels.
 * Swipe left → onNext; swipe right → onPrev.
 */
export function useSwipeCarousel({ enabled = true, onNext, onPrev }) {
  const startRef = useRef(null);
  const draggingRef = useRef(false);

  const finishSwipe = useCallback(
    (clientX) => {
      if (!enabled || !startRef.current) return;
      const dx = startRef.current.x - clientX;
      startRef.current = null;
      draggingRef.current = false;
      if (Math.abs(dx) < SWIPE_PX) return;
      if (dx > 0) onNext?.();
      else onPrev?.();
    },
    [enabled, onNext, onPrev]
  );

  const handlers = useMemo(
    () => ({
      onTouchStart: (e) => {
        if (!enabled) return;
        startRef.current = { x: e.targetTouches[0].clientX };
        draggingRef.current = true;
      },
      onTouchEnd: (e) => {
        if (!enabled) return;
        finishSwipe(e.changedTouches[0].clientX);
      },
      onTouchCancel: () => {
        startRef.current = null;
        draggingRef.current = false;
      },
      onPointerDown: (e) => {
        if (!enabled || e.pointerType === 'touch') return;
        startRef.current = { x: e.clientX };
        draggingRef.current = true;
        e.currentTarget.setPointerCapture?.(e.pointerId);
      },
      onPointerUp: (e) => {
        if (!enabled || e.pointerType === 'touch') return;
        finishSwipe(e.clientX);
        try {
          e.currentTarget.releasePointerCapture?.(e.pointerId);
        } catch {
          /* ignore */
        }
      },
      onPointerCancel: (e) => {
        if (e.pointerType === 'touch') return;
        startRef.current = null;
        draggingRef.current = false;
      },
    }),
    [enabled, finishSwipe]
  );

  return handlers;
}

export default useSwipeCarousel;
