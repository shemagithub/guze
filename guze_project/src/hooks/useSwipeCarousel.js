import { useRef, useCallback, useMemo } from 'react';

const SWIPE_PX = 36;
const DRAG_START_PX = 8;

/**
 * Touch + mouse/pointer swipe handlers for image carousels.
 * Swipe left → onNext; swipe right → onPrev.
 *
 * Pointer capture is deferred until the user actually drags so plain clicks
 * still reach child buttons (e.g. open fullscreen).
 */
export function useSwipeCarousel({ enabled = true, onNext, onPrev }) {
  const startRef = useRef(null);
  const draggingRef = useRef(false);
  const capturedRef = useRef(false);

  const resetPointer = useCallback((target, pointerId) => {
    startRef.current = null;
    draggingRef.current = false;
    if (capturedRef.current) {
      try {
        target?.releasePointerCapture?.(pointerId);
      } catch {
        /* ignore */
      }
      capturedRef.current = false;
    }
  }, []);

  const finishSwipe = useCallback(
    (clientX, target, pointerId) => {
      if (!enabled || !startRef.current) {
        resetPointer(target, pointerId);
        return;
      }
      const dx = startRef.current.x - clientX;
      resetPointer(target, pointerId);
      if (Math.abs(dx) < SWIPE_PX) return;
      if (dx > 0) onNext?.();
      else onPrev?.();
    },
    [enabled, onNext, onPrev, resetPointer]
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
        startRef.current = { x: e.clientX, y: e.clientY };
        draggingRef.current = false;
        capturedRef.current = false;
      },
      onPointerMove: (e) => {
        if (!enabled || e.pointerType === 'touch' || !startRef.current) return;
        const dx = Math.abs(e.clientX - startRef.current.x);
        if (!capturedRef.current && dx >= DRAG_START_PX) {
          draggingRef.current = true;
          capturedRef.current = true;
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }
      },
      onPointerUp: (e) => {
        if (!enabled || e.pointerType === 'touch') return;
        finishSwipe(e.clientX, e.currentTarget, e.pointerId);
      },
      onPointerCancel: (e) => {
        if (e.pointerType === 'touch') return;
        resetPointer(e.currentTarget, e.pointerId);
      },
    }),
    [enabled, finishSwipe, resetPointer]
  );

  return handlers;
}

export default useSwipeCarousel;
