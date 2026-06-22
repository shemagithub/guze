const GUEST_CART_KEY = 'guest_cart';
const WISHLIST_IDS_KEY = 'wishlist_ids';
const CART_IDS_KEY = 'cart_ids';

function readGuestCartRaw() {
  try {
    const raw = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((i) => i?.productId != null) : [];
  } catch {
    return [];
  }
}

function migrateLegacyCartIds() {
  const cart = readGuestCartRaw();
  if (cart.length > 0) return cart;
  try {
    const ids = JSON.parse(localStorage.getItem(CART_IDS_KEY) || '[]');
    if (!Array.isArray(ids) || ids.length === 0) return [];
    const migrated = ids.map((id) => ({ productId: id, quantity: 1 }));
    writeGuestCart(migrated);
    return migrated;
  } catch {
    return [];
  }
}

function writeGuestCart(items) {
  localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  localStorage.setItem(CART_IDS_KEY, JSON.stringify(items.map((i) => i.productId)));
  try {
    window.dispatchEvent(new Event('cart:updated'));
  } catch {}
}

export function getGuestCart() {
  return migrateLegacyCartIds();
}

export function isInGuestCart(productId) {
  return getGuestCart().some((i) => i.productId === productId);
}

export function addToGuestCart(productId, quantity = 1) {
  const cart = getGuestCart();
  const existing = cart.find((i) => i.productId === productId);
  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({ productId, quantity: Math.max(1, quantity) });
  }
  writeGuestCart(cart);
}

export function removeFromGuestCart(productId) {
  writeGuestCart(getGuestCart().filter((i) => i.productId !== productId));
}

export function updateGuestCartQuantity(productId, quantity) {
  if (quantity <= 0) {
    removeFromGuestCart(productId);
    return;
  }
  const cart = getGuestCart();
  const item = cart.find((i) => i.productId === productId);
  if (item) {
    item.quantity = quantity;
  } else {
    cart.push({ productId, quantity });
  }
  writeGuestCart(cart);
}

export function getWishlistIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(WISHLIST_IDS_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function isInGuestWishlist(productId) {
  return getWishlistIds().includes(productId);
}

export function addToGuestWishlist(productId) {
  const ids = getWishlistIds();
  if (!ids.includes(productId)) {
    localStorage.setItem(WISHLIST_IDS_KEY, JSON.stringify([...ids, productId]));
    try {
      window.dispatchEvent(new Event('wishlist:updated'));
    } catch {}
  }
}

export function removeFromGuestWishlist(productId) {
  const next = getWishlistIds().filter((id) => id !== productId);
  localStorage.setItem(WISHLIST_IDS_KEY, JSON.stringify(next));
  try {
    window.dispatchEvent(new Event('wishlist:updated'));
  } catch {}
}

const PRODUCTS_CACHE_TTL_MS = 60_000;
let productsListCache = null;
let productsListCacheAt = 0;
let productsListInFlight = null;

async function fetchAllProducts(apiBaseUrl) {
  const now = Date.now();
  if (productsListCache && now - productsListCacheAt < PRODUCTS_CACHE_TTL_MS) {
    return productsListCache;
  }
  if (productsListInFlight) return productsListInFlight;

  productsListInFlight = (async () => {
    try {
      const res = await fetch(`${apiBaseUrl}/products`);
      if (!res.ok) return null;
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];
      productsListCache = list;
      productsListCacheAt = Date.now();
      return list;
    } catch {
      return null;
    } finally {
      productsListInFlight = null;
    }
  })();

  return productsListInFlight;
}

export async function syncGuestDataToServer(apiBaseUrl, token) {
  if (!token) return;

  const cart = getGuestCart();
  const wishlistIds = getWishlistIds();

  await Promise.all(
    cart.map((item) =>
      fetch(`${apiBaseUrl}/cart`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ productId: item.productId, quantity: item.quantity }),
      }).catch(() => null)
    )
  );

  await Promise.all(
    wishlistIds.map((productId) =>
      fetch(`${apiBaseUrl}/wishlist`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ productId }),
      }).catch(() => null)
    )
  );

  localStorage.removeItem(GUEST_CART_KEY);
  try {
    window.dispatchEvent(new Event('cart:updated'));
    window.dispatchEvent(new Event('wishlist:updated'));
  } catch {}
}

export async function fetchGuestCartProducts(apiBaseUrl, imageBase, placeholder = '/placeholder-image.jpg') {
  const guestItems = getGuestCart();
  if (guestItems.length === 0) return [];

  const products = await fetchAllProducts(apiBaseUrl);
  if (!products) return [];
  const qtyMap = new Map(guestItems.map((i) => [i.productId, i.quantity]));

  return (Array.isArray(products) ? products : [])
    .filter((p) => qtyMap.has(p.id))
    .map((p) => ({
      id: p.id,
      name: p.title || 'Product',
      image: p.frontimage ? `${imageBase}${p.frontimage}` : placeholder,
      price: p.price,
      quantity: qtyMap.get(p.id) || 1,
      description: p.details || p.description || '',
      material: p.material || '',
      size: p.size || '',
      washable: p.washable || 'Yes',
    }));
}

export async function fetchGuestWishlistProducts(apiBaseUrl, imageBase, placeholder) {
  const ids = getWishlistIds();
  if (ids.length === 0) return [];

  const products = await fetchAllProducts(apiBaseUrl);
  if (!products) return [];
  const idSet = new Set(ids);

  return (Array.isArray(products) ? products : [])
    .filter((p) => idSet.has(p.id))
    .map((p) => ({
      id: p.id,
      name: p.title || 'Product',
      image: p.frontimage ? `${imageBase}${p.frontimage}` : placeholder,
      price: p.price,
      details: p.details || '',
      material: p.material || '',
      size: p.size || '',
      raw: p,
    }));
}
