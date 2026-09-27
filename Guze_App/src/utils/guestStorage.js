import { storage } from './storage';

const CART_KEY = 'guest_cart';
const WISHLIST_KEY = 'wishlist_ids';

export async function getGuestCart() {
  try {
    const raw = await storage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((i) => i?.productId != null) : [];
  } catch {
    return [];
  }
}

async function writeGuestCart(items) {
  await storage.setItem(CART_KEY, JSON.stringify(items));
}

export async function addToGuestCart(productId, quantity = 1) {
  const cart = await getGuestCart();
  const existing = cart.find((i) => i.productId === productId);
  if (existing) existing.quantity = Math.max(1, (existing.quantity || 1) + quantity);
  else cart.push({ productId, quantity: Math.max(1, quantity) });
  await writeGuestCart(cart);
  return cart;
}

export async function removeFromGuestCart(productId) {
  const next = (await getGuestCart()).filter((i) => i.productId !== productId);
  await writeGuestCart(next);
  return next;
}

export async function updateGuestCartQuantity(productId, quantity) {
  if (quantity <= 0) return removeFromGuestCart(productId);
  const cart = await getGuestCart();
  const item = cart.find((i) => i.productId === productId);
  if (item) item.quantity = quantity;
  else cart.push({ productId, quantity });
  await writeGuestCart(cart);
  return cart;
}

export async function clearGuestCart() {
  await storage.removeItem(CART_KEY);
}

export async function getGuestWishlist() {
  try {
    const raw = await storage.getItem(WISHLIST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function addToGuestWishlist(productId) {
  const ids = await getGuestWishlist();
  if (!ids.includes(productId)) ids.push(productId);
  await storage.setItem(WISHLIST_KEY, JSON.stringify(ids));
  return ids;
}

export async function removeFromGuestWishlist(productId) {
  const ids = (await getGuestWishlist()).filter((id) => id !== productId);
  await storage.setItem(WISHLIST_KEY, JSON.stringify(ids));
  return ids;
}

export async function clearGuestWishlist() {
  await storage.removeItem(WISHLIST_KEY);
}
