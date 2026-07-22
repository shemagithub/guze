import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

// Fires a brief global loader on route changes (not initial mount)
export default function useGlobalRouteLoading() {
  const location = useLocation();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return undefined;
    }

    try {
      window.dispatchEvent(new CustomEvent('loading:show', { detail: { message: 'Loading...' } }));
      const t = setTimeout(() => {
        window.dispatchEvent(new Event('loading:hide'));
      }, 400);
      return () => clearTimeout(t);
    } catch {
      return undefined;
    }
  }, [location.pathname, location.search, location.hash]);
}


