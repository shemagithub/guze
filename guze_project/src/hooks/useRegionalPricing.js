import { useEffect } from 'react';
import { initRegionalPricing } from '~utils/regionalPricing';

/** Detect geo-based pricing from visitor network on load (and when tab regains focus). */
export default function useRegionalPricing() {
  useEffect(() => {
    initRegionalPricing();

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        initRegionalPricing();
      }
    };

    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);
}
