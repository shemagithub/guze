import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { storage } from '../utils/storage';
import { apiFetch, authHeaders } from '../utils/apiClient';
import {
  clearGuestCart,
  clearGuestWishlist,
  getGuestCart,
  getGuestWishlist,
} from '../utils/guestStorage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [savedToken, savedUser] = await Promise.all([
          storage.getItem('token'),
          storage.getItem('user'),
        ]);
        if (savedToken) setToken(savedToken);
        if (savedUser) setUser(JSON.parse(savedUser));
      } catch {
        /* ignore */
      } finally {
        setBooting(false);
      }
    })();
  }, []);

  const persistSession = useCallback(async (nextToken, nextUser) => {
    setToken(nextToken);
    setUser(nextUser);
    if (nextToken) await storage.setItem('token', nextToken);
    else await storage.removeItem('token');
    if (nextUser) await storage.setItem('user', JSON.stringify(nextUser));
    else await storage.removeItem('user');
  }, []);

  const syncGuestData = useCallback(async (authToken) => {
    try {
      const cart = await getGuestCart();
      for (const item of cart) {
        await apiFetch('/cart', {
          method: 'POST',
          headers: authHeaders(authToken),
          body: JSON.stringify({ productId: item.productId, quantity: item.quantity || 1 }),
        });
      }
      const wishlist = await getGuestWishlist();
      for (const productId of wishlist) {
        await apiFetch('/wishlist', {
          method: 'POST',
          headers: authHeaders(authToken),
          body: JSON.stringify({ productId }),
        });
      }
      await clearGuestCart();
      await clearGuestWishlist();
    } catch (e) {
      console.warn('Guest sync failed', e?.message);
    }
  }, []);

  const login = useCallback(
    async (email, password) => {
      const { response, data } = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) {
        const err = new Error(data?.error || data?.message || 'Login failed');
        err.data = data;
        err.status = response.status;
        throw err;
      }
      const nextToken = data.token;
      const nextUser = data.user || data;
      await persistSession(nextToken, nextUser);
      await syncGuestData(nextToken);
      return data;
    },
    [persistSession, syncGuestData]
  );

  const register = useCallback(async (payload) => {
    const { response, data } = await apiFetch('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw new Error(data?.error || data?.message || 'Registration failed');
    }
    return data;
  }, []);

  const logout = useCallback(async () => {
    await persistSession(null, null);
  }, [persistSession]);

  const value = useMemo(
    () => ({
      token,
      user,
      booting,
      isAuthenticated: Boolean(token),
      login,
      register,
      logout,
      setUser,
      persistSession,
    }),
    [token, user, booting, login, register, logout, persistSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
