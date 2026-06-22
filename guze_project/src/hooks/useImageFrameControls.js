import { useState, useRef, useEffect, useCallback } from 'react';

const HIDE_AFTER_TOUCH_MS = 2800;

/** Show prev/next controls on hover (desktop) or while touching the frame (mobile). */
export function useImageFrameControls() {
  const [touchActive, setTouchActive] = useState(false);
  const hideTimerRef = useRef(null);

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const showTouchControls = useCallback(() => {
    clearHideTimer();
    setTouchActive(true);
  }, [clearHideTimer]);

  const scheduleHideTouchControls = useCallback(() => {
    clearHideTimer();
    hideTimerRef.current = setTimeout(() => setTouchActive(false), HIDE_AFTER_TOUCH_MS);
  }, [clearHideTimer]);

  useEffect(() => () => clearHideTimer(), [clearHideTimer]);

  const interactionClassName = touchActive
    ? 'guze-frame-interactive guze-frame-touch-active'
    : 'guze-frame-interactive';

  const interactionHandlers = {
    onTouchStart: showTouchControls,
    onTouchEnd: scheduleHideTouchControls,
    onPointerDown: (e) => {
      if (e.pointerType === 'touch') showTouchControls();
    },
  };

  return { interactionClassName, interactionHandlers, showTouchControls, scheduleHideTouchControls };
}

/** Merge frame control handlers with existing swipe/carousel handlers. */
export function mergeFrameHandlers(frameHandlers, otherHandlers = {}) {
  return {
    ...otherHandlers,
    onTouchStart: (e) => {
      frameHandlers.onTouchStart?.(e);
      otherHandlers.onTouchStart?.(e);
    },
    onTouchEnd: (e) => {
      otherHandlers.onTouchEnd?.(e);
      frameHandlers.onTouchEnd?.(e);
    },
    onPointerDown: (e) => {
      frameHandlers.onPointerDown?.(e);
      otherHandlers.onPointerDown?.(e);
    },
  };
}
