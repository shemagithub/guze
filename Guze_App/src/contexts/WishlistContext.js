import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiFetch, authHeaders } from '../utils/apiClient';
import { useAuth } from './AuthContext';
import {
  addToGuestWishlist,
  getGuestWishlist,
  removeFromGuestWishlist,
} from '../utils/guestStorage';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { token, isAuthenticated } = useAuth();
  const [ids, setIds] = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      if (isAuthenticated && token) {
        const { response, data } = await apiFetch('/wishlist', {
          headers: authHeaders(token),
        });
        if (response.ok) {
          const list = data?.items || data || [];
          setIds(list.map((x) => (typeof x === 'object' ? x.productId ?? x.id : x)));
          return;
        }
      }
      setIds(await getGuestWishlist());
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, token]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const toggle = useCallback(
    async (productId) => {
      const exists = ids.includes(productId);
      if (isAuthenticated && token) {
        if (exists) {
          await apiFetch(`/wishlist/${productId}`, {
            method: 'DELETE',
            headers: authHeaders(token),
          });
        } else {
          await apiFetch('/wishlist', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ productId }),
          });
        }
      } else if (exists) {
        await removeFromGuestWishlist(productId);
      } else {
        await addToGuestWishlist(productId);
      }
      await refresh();
    },
    [ids, isAuthenticated, token, refresh]
  );

  const value = useMemo(
    () => ({ ids, loading, refresh, toggle, has: (id) => ids.includes(id) }),
    [ids, loading, refresh, toggle]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
