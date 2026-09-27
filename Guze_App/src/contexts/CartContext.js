import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiFetch, authHeaders } from '../utils/apiClient';
import { galleryImageUrl, productImageUrl } from '../config/api';
import { useAuth } from './AuthContext';
import {
  addToGuestCart,
  clearGuestCart,
  getGuestCart,
  removeFromGuestCart,
  updateGuestCartQuantity,
} from '../utils/guestStorage';

const CartContext = createContext(null);

function formatWashable(value) {
  if (value === false || value === 0 || value === '0' || value === 'No' || value === 'no') {
    return 'No';
  }
  if (value === true || value === 1 || value === '1' || value === 'Yes' || value === 'yes') {
    return 'Yes';
  }
  if (typeof value === 'string' && value.trim()) return value;
  return 'Yes';
}

function normalizeCartItem(row, product = {}, source = 'product') {
  const id = row.productId ?? row.product_id ?? row.id ?? product.id;
  const frontimage = row.frontimage || product.frontimage || product.image;
  const imageUrl =
    source === 'gallery'
      ? galleryImageUrl(frontimage) || productImageUrl(frontimage)
      : productImageUrl(frontimage) || galleryImageUrl(frontimage);

  return {
    productId: id,
    id,
    quantity: Math.max(1, Number(row.quantity) || 1),
    title: row.title || product.title || product.name || 'Product',
    name: row.title || product.title || product.name || 'Product',
    price: row.price ?? product.price ?? 0,
    discount_price: row.discount_price ?? product.discount_price,
    frontimage,
    imageUrl,
    description: row.description || product.details || product.description || '',
    details: row.details || product.details || product.description || '',
    material: row.material || product.material || '',
    size: row.size || product.size || '',
    washable: formatWashable(row.washable ?? product.washable),
    source,
    raw: product,
  };
}

export function CartProvider({ children }) {
  const { token, isAuthenticated } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const hydrateProducts = useCallback(async (cartRows) => {
    if (!cartRows?.length) return [];

    let products = [];
    let gallery = [];
    try {
      const { response, data } = await apiFetch('/products');
      if (response.ok) {
        products = Array.isArray(data) ? data : data?.products || [];
      }
    } catch {
      /* keep empty */
    }
    try {
      const { response, data } = await apiFetch('/gallery');
      if (response.ok) {
        gallery = Array.isArray(data) ? data : data?.items || data?.gallery || [];
      }
    } catch {
      /* keep empty */
    }

    const byProduct = new Map(products.map((p) => [Number(p.id), p]));
    const byGallery = new Map(gallery.map((g) => [Number(g.id), g]));

    return cartRows
      .map((row) => {
        const id = Number(row.productId ?? row.product_id ?? row.id);
        if (!Number.isFinite(id)) return null;

        const product = byProduct.get(id);
        if (product || row.title || row.frontimage || row.price != null) {
          return normalizeCartItem(row, product || {}, 'product');
        }

        const art = byGallery.get(id);
        if (art) return normalizeCartItem(row, art, 'gallery');

        return normalizeCartItem(row, {}, 'product');
      })
      .filter(Boolean);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      if (isAuthenticated && token) {
        const { response, data } = await apiFetch('/cart', {
          headers: authHeaders(token),
        });
        if (response.ok) {
          const rows = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
          setItems(await hydrateProducts(rows));
          return;
        }
      }
      const guest = await getGuestCart();
      setItems(await hydrateProducts(guest));
    } catch (e) {
      console.warn('Cart refresh failed', e?.message);
      try {
        const guest = await getGuestCart();
        setItems(await hydrateProducts(guest));
      } catch {
        setItems([]);
      }
    } finally {
      setLoading(false);
    }
  }, [hydrateProducts, isAuthenticated, token]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addItem = useCallback(
    async (productId, quantity = 1) => {
      if (isAuthenticated && token) {
        const { response, data } = await apiFetch('/cart', {
          method: 'POST',
          headers: authHeaders(token),
          body: JSON.stringify({ productId, quantity }),
        });
        if (!response.ok) throw new Error(data?.error || data?.details || 'Failed to add to cart');
      } else {
        await addToGuestCart(productId, quantity);
      }
      await refresh();
    },
    [isAuthenticated, token, refresh]
  );

  const removeItem = useCallback(
    async (productId) => {
      if (isAuthenticated && token) {
        await apiFetch(`/cart/${productId}`, {
          method: 'DELETE',
          headers: authHeaders(token),
        });
      } else {
        await removeFromGuestCart(productId);
      }
      await refresh();
    },
    [isAuthenticated, token, refresh]
  );

  const updateQty = useCallback(
    async (productId, quantity) => {
      if (quantity <= 0) {
        await removeItem(productId);
        return;
      }
      if (isAuthenticated && token) {
        await apiFetch(`/cart/${productId}`, {
          method: 'PUT',
          headers: authHeaders(token),
          body: JSON.stringify({ quantity }),
        });
      } else {
        await updateGuestCartQuantity(productId, quantity);
      }
      await refresh();
    },
    [isAuthenticated, token, refresh, removeItem]
  );

  const clearCart = useCallback(async () => {
    try {
      if (isAuthenticated && token) {
        await apiFetch('/cart', {
          method: 'DELETE',
          headers: authHeaders(token),
        });
      }
    } catch (e) {
      console.warn('Server cart clear failed', e?.message);
    }
    try {
      await clearGuestCart();
    } catch {
      /* ignore */
    }
    setItems([]);
  }, [isAuthenticated, token]);

  const count = useMemo(() => items.reduce((sum, i) => sum + (i.quantity || 1), 0), [items]);

  const value = useMemo(
    () => ({ items, loading, count, refresh, addItem, removeItem, updateQty, clearCart }),
    [items, loading, count, refresh, addItem, removeItem, updateQty, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
