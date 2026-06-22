import { useEffect, useState, useCallback } from 'react';
import LoadingScreen from '../../components/LoadingScreen';
import { useNavigate } from 'react-router-dom';
import { formatCurrencySync, formatFrw, getSelectedCurrency, currencies } from "~components/CurrencySelector";
import { API_BASE_URL, IMAGE_BASE, PRODUCT_IMAGE_BASE } from '~config/api';
import {
  getWishlistIds,
  removeFromGuestWishlist,
} from '~utils/guestStorage';
import { handleUnauthorizedResponse } from '~utils/authSession';
import { useAuth } from '~contexts/AuthContext';

const WishlistPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading, token: authToken, logout } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCurrency, setSelectedCurrency] = useState('RWF');

  const loadGuestWishlistItems = async () => {
    const ids = getWishlistIds();
    if (ids.length === 0) {
      setItems([]);
      return;
    }
    const pres = await fetch(`${API_BASE_URL}/products`);
    if (!pres.ok) {
      setItems([]);
      return;
    }
    const products = await pres.json();
    const idSet = new Set(ids);
    const mapped = (Array.isArray(products) ? products : [])
      .filter(p => idSet.has(p.id))
      .map(p => ({
        id: p.id,
        name: p.title || 'Product',
        description: p.details || '',
        material: p.material || '',
        size: p.size || '',
        price: p.price,
        images: [
          p.frontimage ? `${IMAGE_BASE}${p.frontimage}` : null,
          p.image1 ? `${IMAGE_BASE}${p.image1}` : null,
          p.image2 ? `${IMAGE_BASE}${p.image2}` : null,
          p.image3 ? `${IMAGE_BASE}${p.image3}` : null,
          p.image4 ? `${IMAGE_BASE}${p.image4}` : null,
        ].filter(Boolean)
      }));
    setItems(mapped);
  };

  const fetchWishlist = useCallback(async () => {
    if (authLoading) return;
    try {
      if (!isAuthenticated() || !authToken) {
        await loadGuestWishlistItems();
        setLoading(false);
        return;
      }

      const wres = await fetch(`${API_BASE_URL}/wishlist`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });

      if (handleUnauthorizedResponse(wres)) {
        logout();
        await loadGuestWishlistItems();
        setLoading(false);
        return;
      }

      if (!wres.ok) { setItems([]); setLoading(false); return; }
      const wdata = await wres.json();

      // Support both formats:
      // 1) items: number[] (product IDs)
      // 2) items: Product[] (full product objects)
      const raw = Array.isArray(wdata.items) ? wdata.items : [];

      // Case 2: Already product objects
      if (raw.length > 0 && typeof raw[0] === 'object') {
        const mapped = raw.map((p) => ({
          id: p.id,
          name: p.title || 'Product',
          description: p.details || '',
          material: p.material || '',
          size: p.size || '',
          price: p.price,
          images: [
            p.frontimage ? `${IMAGE_BASE}${p.frontimage}` : null,
            p.image1 ? `${IMAGE_BASE}${p.image1}` : null,
            p.image2 ? `${IMAGE_BASE}${p.image2}` : null,
            p.image3 ? `${IMAGE_BASE}${p.image3}` : null,
            p.image4 ? `${IMAGE_BASE}${p.image4}` : null,
          ].filter(Boolean)
        }));
        setItems(mapped);
        setLoading(false);
        return;
      }

      // Case 1: IDs only
      const ids = raw.filter((v) => typeof v === 'number');
      localStorage.setItem('wishlist_ids', JSON.stringify(ids));

      if (ids.length === 0) { setItems([]); setLoading(false); return; }

      const pres = await fetch(`${API_BASE_URL}/products`);
      if (!pres.ok) { setItems([]); setLoading(false); return; }
      const products = await pres.json();
      const idSet = new Set(ids);
      const mapped = (Array.isArray(products) ? products : [])
        .filter(p => idSet.has(p.id))
        .map(p => ({
          id: p.id,
          name: p.title || 'Product',
          description: p.details || '',
          material: p.material || '',
          size: p.size || '',
          price: p.price,
          images: [
            p.frontimage ? `${IMAGE_BASE}${p.frontimage}` : null,
            p.image1 ? `${IMAGE_BASE}${p.image1}` : null,
            p.image2 ? `${IMAGE_BASE}${p.image2}` : null,
            p.image3 ? `${IMAGE_BASE}${p.image3}` : null,
            p.image4 ? `${IMAGE_BASE}${p.image4}` : null,
          ].filter(Boolean)
        }));
      setItems(mapped);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [authLoading, authToken, isAuthenticated, logout]);

  useEffect(() => {
    if (!authLoading) fetchWishlist();
  }, [fetchWishlist, authLoading]);
  useEffect(() => {
    const onUpdated = () => fetchWishlist();
    window.addEventListener('wishlist:updated', onUpdated);
    return () => window.removeEventListener('wishlist:updated', onUpdated);
  }, [fetchWishlist]);

  const handleRemove = async (productId) => {
    try {
      if (!isAuthenticated() || !authToken) {
        removeFromGuestWishlist(productId);
        setItems(prev => prev.filter(i => i.id !== productId));
        return;
      }
      const res = await fetch(`${API_BASE_URL}/wishlist/${productId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (handleUnauthorizedResponse(res)) {
        logout();
        return;
      }
      if (!res.ok) return;
      setItems(prev => prev.filter(i => i.id !== productId));
      try {
        const cached = JSON.parse(localStorage.getItem('wishlist_ids') || '[]');
        const next = (cached || []).filter((id) => id !== productId);
        localStorage.setItem('wishlist_ids', JSON.stringify(next));
      } catch {}
      try { window.dispatchEvent(new Event('wishlist:updated')); } catch {}
    } catch {}
  };

  // Currency conversion effect
  useEffect(() => {
    const updateCurrency = () => {
      setSelectedCurrency(getSelectedCurrency());
    };

    updateCurrency();

    const handleCurrencyUpdate = () => {
      updateCurrency();
    };

    window.addEventListener('currency:updated', handleCurrencyUpdate);
    return () => {
      window.removeEventListener('currency:updated', handleCurrencyUpdate);
    };
  }, []);

  const goToPayment = (item) => {
    const additionalImages = item.images && item.images.length > 0 ? item.images : [null];
    const productDetails = {
      id: item.id,
      name: item.name,
      price: String(item.price ?? ''),
      description: item.description || '',
      details: { material: item.material || '', size: item.size || '' },
      images: { mainImage: additionalImages[0], additionalImages },
      currentImageIndex: 0
    };
    navigate('/payment', { state: { productDetails } });
  };

  if (loading) return (
    <LoadingScreen fullScreen text="Loading wishlist..." bgClassName="bg-[#FEF7DD] pt-24" />
  );

  return (
    <div className="min-h-screen bg-[#FEF7DD] pt-24 pb-10 px-4">
      <div className="max-w-[1200px] mx-auto">
        <div className="mb-4">
          <div className="flex gap-3 overflow-x-auto scrollbar-hide">
            <button
              onClick={() => navigate('/cart')}
              className="px-4 py-2 rounded-full border border-gray-200 bg-white text-gray-700 whitespace-nowrap"
            >
              Cart
            </button>
            <button
              className="px-4 py-2 rounded-full border border-[#2c2c6c] bg-[#2c2c6c] text-white whitespace-nowrap"
            >
              Wishlist
            </button>
            <button
              onClick={() => navigate('/profile')}
              className="px-4 py-2 rounded-full border border-gray-200 bg-white text-gray-700 whitespace-nowrap"
            >
              Reviews
            </button>
          </div>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold mb-6">My Wishlist</h1>
        {items.length === 0 ? (
          <div className="text-gray-600">Your wishlist is empty.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map(item => (
              <div key={item.id} className="bg-white rounded-xl p-3 shadow">
                <div className="relative aspect-video bg-gray-50 rounded-lg overflow-hidden">
                  {item.images[0] && (
                    <img src={item.images[0]} alt={item.name} className="w-full h-full object-contain" />
                  )}
                  <button
                    onClick={() => handleRemove(item.id)}
                    className="absolute top-2 right-2 bg-white/90 border border-gray-200 rounded-full px-3 py-1 text-xs hover:bg-white"
                  >
                    Remove
                  </button>
                </div>
                <h3 className="mt-3 font-semibold line-clamp-1">{item.name}</h3>
                <p className="text-sm text-gray-600 line-clamp-2">{item.description}</p>
                <div className="mt-3 flex items-center justify-between">
                  <div className="flex flex-col">
                    {selectedCurrency !== 'RWF' ? (
                      <>
                        <span className="text-xs text-gray-500 line-through font-normal">{formatFrw(item.price)}</span>
                        <span className="font-bold">{formatCurrencySync(parseFloat(item.price) || 0, selectedCurrency)}</span>
                      </>
                    ) : (
                      <span className="font-bold">{formatFrw(item.price)}</span>
                    )}
                  </div>
                  <button
                    onClick={() => goToPayment(item)}
                    className="bg-[#FFA500] text-white px-4 py-1.5 rounded-full text-sm hover:bg-[#ffb400]"
                  >
                    Buy Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default WishlistPage;