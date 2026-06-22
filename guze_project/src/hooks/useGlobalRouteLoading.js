import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Fires a brief global loader on route changes
export default function useGlobalRouteLoading() {
  const location = useLocation();
  useEffect(() => {
    try {
      window.dispatchEvent(new CustomEvent('loading:show', { detail: { message: 'Loading...' } }));
      const t = setTimeout(() => {
        window.dispatchEvent(new Event('loading:hide'));
      }, 400);
      return () => clearTimeout(t);
    } catch {}
  }, [location.pathname, location.search, location.hash]);
}


