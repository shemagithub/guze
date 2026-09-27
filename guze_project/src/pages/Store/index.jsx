import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import Image1 from "~assets/img/img-gitanu-png.png";
import Image2 from "~assets/img/brushes.png";
import Image3 from "~assets/img/brushes.png";
import Image4 from "~assets/img/book.png";
import { API_BASE_URL, IMAGE_BASE, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';

import {
  addToGuestCart,
  removeFromGuestCart,
  addToGuestWishlist,
  removeFromGuestWishlist,
} from '~utils/guestStorage';
import { useAuth } from '~contexts/AuthContext';
import LoadingScreen from '~components/LoadingScreen';
import OptimizedImage from '~components/OptimizedImage';
import Seo from '~components/SEO/Seo';
import Breadcrumbs from '~components/SEO/Breadcrumbs';

const STORE_PAGE_BG = '#FFFBE6';
const STORE_NAVY = '#3F4491';
const STORE_ORANGE = '#FFA500';

// Fallback local image helper
const withImage = (filename, fallback) => filename ? (IMAGE_BASE + filename) : fallback;

const isWashable = (value) =>
  value === 1 || value === '1' || value === true || value === 'true';

const ShoeCard = ({ shoe }) => {
  const navigate = useNavigate();
  const { isAuthenticated, token: authToken } = useAuth();
  const [isFav, setIsFav] = useState(false);
  const [isInCart, setIsInCart] = useState(false);
  const isSoldOut = shoe.status === 'sold';
  const canReorder = shoe.reorder !== 'off';

  useEffect(() => {
    // Initialize from cached wishlist ids if present
    try {
      const cached = JSON.parse(localStorage.getItem('wishlist_ids') || '[]');
      setIsFav(Array.isArray(cached) && cached.includes(shoe.id));
      const cartCached = JSON.parse(localStorage.getItem('cart_ids') || '[]');
      setIsInCart(Array.isArray(cartCached) && cartCached.includes(shoe.id));
    } catch {}
  }, [shoe.id]);

  const toggleFavorite = async () => {
    if (!isAuthenticated()) {
      if (isFav) {
        removeFromGuestWishlist(shoe.id);
        setIsFav(false);
      } else {
        addToGuestWishlist(shoe.id);
        setIsFav(true);
      }
      return;
    }
    try {
      if (isFav) {
        const res = await fetch(`${API_BASE_URL}/wishlist/${shoe.id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${authToken}` }
        });
        if (!res.ok) throw new Error('Failed');
        setIsFav(false);
        // Update cache
        const cached = JSON.parse(localStorage.getItem('wishlist_ids') || '[]');
        localStorage.setItem('wishlist_ids', JSON.stringify((cached || []).filter((id) => id !== shoe.id)));
        try { window.dispatchEvent(new Event('wishlist:updated')); } catch {}
      } else {
        const res = await fetch(`${API_BASE_URL}/wishlist`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${authToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId: shoe.id })
        });
        if (!res.ok) throw new Error('Failed');
        setIsFav(true);
        const cached = JSON.parse(localStorage.getItem('wishlist_ids') || '[]');
        const setArr = new Set([...(Array.isArray(cached) ? cached : []), shoe.id]);
        localStorage.setItem('wishlist_ids', JSON.stringify(Array.from(setArr)));
        try { window.dispatchEvent(new Event('wishlist:updated')); } catch {}
      }
    } catch (e) {
      console.error('Wishlist toggle error', e);
    }
  };

  const handleAddToCart = async () => {
    if (!isAuthenticated()) {
      if (isInCart) {
        removeFromGuestCart(shoe.id);
        setIsInCart(false);
      } else {
        addToGuestCart(shoe.id, 1);
        setIsInCart(true);
      }
      return;
    }
    try {
      if (isInCart) {
        const res = await fetch(`${API_BASE_URL}/cart/${shoe.id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${authToken}` }
        });
        if (!res.ok) throw new Error('Failed to remove from cart');
        setIsInCart(false);
        try {
          const cached = JSON.parse(localStorage.getItem('cart_ids') || '[]');
          const next = (cached || []).filter((id) => id !== shoe.id);
          localStorage.setItem('cart_ids', JSON.stringify(next));
        } catch {}
        try { window.dispatchEvent(new Event('cart:updated')); } catch {}
      } else {
        const res = await fetch(`${API_BASE_URL}/cart`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${authToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId: shoe.id, quantity: 1 })
        });
        if (!res.ok) throw new Error('Failed to add to cart');
        setIsInCart(true);
        try {
          const cached = JSON.parse(localStorage.getItem('cart_ids') || '[]');
          const setArr = new Set([...(Array.isArray(cached) ? cached : []), shoe.id]);
          localStorage.setItem('cart_ids', JSON.stringify(Array.from(setArr)));
        } catch {}
        try { window.dispatchEvent(new Event('cart:updated')); } catch {}
      }
    } catch (e) {
      console.error('Add to cart error', e);
    }
  };

  const goToPayment = () => {
    const productImages = {
      mainImage: shoe.images?.[0]?.url || shoe.image,
      additionalImages: [
        shoe.images?.[0]?.url || shoe.image,
        shoe.images?.[1]?.url || Image2,
        shoe.images?.[2]?.url || Image3,
        shoe.images?.[3]?.url || Image4,
      ],
    };

    navigate('/payment', {
      state: {
        productDetails: {
          ...shoe,
          images: productImages,
          currentImageIndex: 0,
        },
      },
    });
  };

  const detailParts = [
    shoe.details?.material,
    shoe.details?.size ? `Size: ${shoe.details.size}` : '',
    shoe.details?.washable !== undefined && shoe.details?.washable !== ''
      ? (isWashable(shoe.details.washable) ? 'Washable' : 'Not washable')
      : '',
  ].filter(Boolean);

  const shortDescription = shoe.description
    ? `${shoe.description.split(' ').slice(0, 12).join(' ')}${shoe.description.split(' ').length > 12 ? '...' : ''}`
    : '';

  const favBtnClass =
    isSoldOut || isFav
      ? 'text-white'
      : 'bg-white text-gray-600 border-gray-300';

  const cartBtnClass = isInCart
    ? 'text-white'
    : 'bg-white text-gray-600 border-gray-300';

  return (
    <article className="flex flex-col rounded-2xl bg-white p-4 shadow-[0_2px_12px_rgba(0,0,0,0.06)] transition-shadow duration-200 hover:shadow-[0_4px_20px_rgba(0,0,0,0.08)]">
      <div className="mb-3 overflow-hidden rounded-xl bg-white ring-1 ring-black/[0.05] sm:mb-4">
        <div className="flex aspect-[4/3] items-center justify-center p-3 sm:p-4">
          <OptimizedImage
            src={shoe.images?.[0]?.url || shoe.image}
            alt={`${shoe.name} - Front View`}
            className="max-h-full w-full object-contain"
            fit="contain"
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col">
        <h2 className="text-sm font-bold uppercase tracking-wide text-black sm:text-base line-clamp-2">
          {shoe.name}
        </h2>

        {shortDescription && (
          <p className="mt-1.5 text-xs leading-snug text-[#6B7280] sm:text-sm line-clamp-2">
            {shortDescription}
          </p>
        )}

        <div className="mt-2.5 flex items-start justify-between gap-2 sm:mt-3">
          <p className="min-w-0 flex-1 text-[11px] leading-relaxed text-[#6B7280] sm:text-xs">
            {detailParts.join(' · ')}
          </p>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold sm:text-xs ${
              isSoldOut
                ? 'bg-[#FCE4EC] text-[#B71C1C]'
                : 'bg-[#E8F5E9] text-[#2E7D32]'
            }`}
          >
            {isSoldOut ? 'Sold out' : 'Available'}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-2">
          {isSoldOut ? (
            <button
              type="button"
              onClick={goToPayment}
              disabled={!canReorder}
              className={`min-w-0 flex-[2] rounded-full py-2.5 text-xs font-bold uppercase tracking-wide text-white shadow-sm transition-all duration-200 sm:text-sm ${
                canReorder
                  ? 'active:scale-95 hover:opacity-90'
                  : 'cursor-not-allowed bg-gray-400'
              }`}
              style={canReorder ? { backgroundColor: STORE_NAVY } : undefined}
            >
              RE-ORDER
            </button>
          ) : (
            <button
              type="button"
              onClick={goToPayment}
              className="min-w-0 flex-[2] rounded-full py-2.5 text-xs font-bold uppercase tracking-wide text-white shadow-sm transition-all duration-200 hover:opacity-90 active:scale-95 sm:text-sm"
              style={{ backgroundColor: STORE_ORANGE }}
            >
              BUY NOW
            </button>
          )}

          <button
            type="button"
            onClick={toggleFavorite}
            className={`${favBtnClass} flex h-9 w-9 shrink-0 items-center justify-center rounded-full border shadow-sm transition-colors duration-200 hover:opacity-90 sm:h-10 sm:w-10`}
            style={
              isSoldOut || isFav
                ? { backgroundColor: STORE_NAVY, borderColor: STORE_NAVY }
                : undefined
            }
            title={isFav ? 'Remove from Wishlist' : 'Add to Wishlist'}
          >
            <svg className="h-4 w-4 sm:h-[18px] sm:w-[18px]" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 6 4 4 6.5 4 8.04 4 9.54 4.81 10.35 6.09 11.16 4.81 12.66 4 14.2 4 16.7 4 18.7 6 18.7 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                fill={isFav || isSoldOut ? '#ffffff' : 'none'}
                stroke={isFav || isSoldOut ? '#ffffff' : 'currentColor'}
                strokeWidth="2"
              />
            </svg>
          </button>

          <button
            type="button"
            onClick={handleAddToCart}
            className={`${cartBtnClass} flex h-9 w-9 shrink-0 items-center justify-center rounded-full border shadow-sm transition-colors duration-200 hover:opacity-90 sm:h-10 sm:w-10`}
            style={
              isInCart
                ? { backgroundColor: STORE_NAVY, borderColor: STORE_NAVY }
                : undefined
            }
            title={isInCart ? 'Remove from Cart' : 'Add to Cart'}
          >
            <svg className="h-4 w-4 sm:h-[18px] sm:w-[18px]" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2 9h14l-2-9M9 21a2 2 0 100-4 2 2 0 000 4zm6 0a2 2 0 100-4 2 2 0 000 4z"
                fill={isInCart ? '#ffffff' : 'none'}
                stroke={isInCart ? '#ffffff' : 'currentColor'}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </article>
  );
};

const StorePage = () => {
  const { token: authToken } = useAuth();
  const [currentPage, setCurrentPage] = useState(0);
  const ITEMS_PER_PAGE = 9;
  const [shoes, setShoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isOverBlueBackground, setIsOverBlueBackground] = useState(false);
  const buttonRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const fetchProducts = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/products`);
        if (!res.ok) throw new Error('Failed to fetch products');
        const data = await res.json();
        if (cancelled) return;

        const mapped = (Array.isArray(data) ? data : []).map((p) => ({
          id: p.id,
          name: p.title || 'Product',
          description: p.description || p.details || '',
          status: p.status === 'sold' ? 'sold' : 'available',
          reorder: p.reorder === 'off' ? 'off' : 'on',
          details: {
            material: p.material || '',
            size: p.size || '',
            washable: (p.washable ?? ''),
          },
          price: String(p.price ?? ''),
          images: [
            { id: 1, url: withImage(p.frontimage, Image1), alt: 'Front view' },
            { id: 2, url: withImage(p.image1, Image2), alt: 'Side view' },
            { id: 3, url: withImage(p.image2, Image3), alt: 'Back view' },
            { id: 4, url: withImage(p.image3 || p.image4, Image4), alt: 'Detail view' },
          ],
        }));
        setShoes(mapped);
      } catch (e) {
        if (!cancelled) setShoes([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchProducts();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!authToken) return;

    let cancelled = false;

    const syncWishlist = async () => {
      try {
        const wres = await fetch(`${API_BASE_URL}/wishlist`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (!wres.ok || cancelled) return;
        const wdata = await wres.json();
        if (wdata && Array.isArray(wdata.items)) {
          localStorage.setItem('wishlist_ids', JSON.stringify(wdata.items));
          window.dispatchEvent(new Event('wishlist:updated'));
        }
      } catch {}
    };

    syncWishlist();
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  // Detect if button is over blue background
  useEffect(() => {
    const checkBackgroundColor = () => {
      if (!buttonRef.current) return;
      
      const buttonRect = buttonRef.current.getBoundingClientRect();
      const centerX = buttonRect.left + buttonRect.width / 2;
      const centerY = buttonRect.top + buttonRect.height / 2;
      
      // Temporarily hide button to check what's behind it
      const originalDisplay = buttonRef.current.style.display;
      buttonRef.current.style.display = 'none';
      buttonRef.current.style.pointerEvents = 'none';
      
      // Get element at button position (now behind the button)
      const elementBelow = document.elementFromPoint(centerX, centerY);
      
      // Restore button
      buttonRef.current.style.display = originalDisplay || '';
      buttonRef.current.style.pointerEvents = '';
      
      if (!elementBelow) {
        setIsOverBlueBackground(false);
        return;
      }
      
      // Traverse up the DOM tree to find the background color
      let currentElement = elementBelow;
      let isBlue = false;
      
      while (currentElement && currentElement !== document.body) {
        // Skip the button container itself
        if (currentElement === buttonRef.current || currentElement === buttonRef.current.parentElement) {
          currentElement = currentElement.parentElement;
          continue;
        }
        
        const computedStyle = window.getComputedStyle(currentElement);
        const bgColor = computedStyle.backgroundColor;
        
        // Check if background color is blue (RGB values for blue shades)
        if (bgColor && bgColor !== 'rgba(0, 0, 0, 0)' && bgColor !== 'transparent') {
          // Extract RGB values
          const rgbMatch = bgColor.match(/\d+/g);
          if (rgbMatch && rgbMatch.length >= 3) {
            const r = parseInt(rgbMatch[0]);
            const g = parseInt(rgbMatch[1]);
            const b = parseInt(rgbMatch[2]);
            
            // Check if it's a blue color (blue component is highest or significantly high)
            // This detects colors like #3F4491 or other blue shades
            if (b > r && b > g && b > 100) {
              isBlue = true;
              break;
            }
            // Also check for specific blue hex colors
            const hexColor = rgbToHex(r, g, b);
            if (isBlueColor(hexColor)) {
              isBlue = true;
              break;
            }
          }
        }
        currentElement = currentElement.parentElement;
      }
      
      setIsOverBlueBackground(isBlue);
    };

    // Helper function to convert RGB to hex
    const rgbToHex = (r, g, b) => {
      return "#" + [r, g, b].map(x => {
        const hex = x.toString(16);
        return hex.length === 1 ? "0" + hex : hex;
      }).join("");
    };

    // Helper function to check if color is blue
    const isBlueColor = (hex) => {
      const blueColors = ['#3F4491', '#353A7D', '#333B8A', '#2C2C6C', '#0000FF', '#0066CC'];
      return blueColors.includes(hex.toUpperCase());
    };

    // Check on scroll and resize
    const handleScroll = () => {
      requestAnimationFrame(checkBackgroundColor);
    };
    
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    
    // Initial check
    setTimeout(checkBackgroundColor, 100);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [shoes, currentPage]);

  const totalPages = Math.ceil(shoes.length / ITEMS_PER_PAGE) || 1;

  const handleNextPage = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages - 1));
  };

  const handlePrevPage = () => {
    setCurrentPage(prev => Math.max(prev - 1, 0));
  };

  const pageItems = shoes.slice(
    currentPage * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE + ITEMS_PER_PAGE
  );
  const navigate = useNavigate();

  const handleCreateCustomDesign = () => {
    // Navigate to custom order page
    navigate('/custom-order');
  };

  return (
    <>
    <Seo
      title="Shop Custom Shoes & Art Supplies"
      description="Browse the GUZE Kustomz store — custom shoes, art supplies, books, and fashion items. Order online with delivery in Kigali and across Rwanda."
      path="/store"
      breadcrumbs={[
        { name: 'Home', path: '/' },
        { name: 'Shop Store' },
      ]}
    />
    <div
      className="min-h-screen pt-20 sm:pt-24 md:pt-28 pb-8 sm:pb-12 px-3 sm:px-6 md:px-8 relative"
      style={{ backgroundColor: STORE_PAGE_BG }}
    >
      <Breadcrumbs
        items={[{ name: 'Home', path: '/' }, { name: 'Shop Store' }]}
        className="mb-4 max-w-7xl mx-auto"
      />
      {/* Fixed Button Overlay - Bottom Center */}
      <div className="fixed bottom-20 sm:bottom-24 md:bottom-20 lg:bottom-20 xl:bottom-6 left-1/2 transform -translate-x-1/2 z-50">
        <button
          ref={buttonRef}
          onClick={handleCreateCustomDesign}
          className={`${isOverBlueBackground 
            ? 'text-[#3F4491] hover:opacity-90' 
            : 'text-white hover:opacity-90'} 
            px-3 py-2 sm:px-6 sm:py-3 md:px-8 md:py-4 
            rounded-full font-medium text-xs sm:text-sm md:text-base
            shadow-lg hover:shadow-xl 
            transition-all duration-200 active:transform active:scale-95
            whitespace-nowrap max-w-[82vw] sm:max-w-none`}
          style={{
            backgroundColor: isOverBlueBackground ? STORE_ORANGE : STORE_NAVY,
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
          }}
        >
          Create my custom design
        </button>
      </div>

      <div className="max-w-[1440px] mx-auto">
        {/* Header Section */}
        <div className="mb-6 sm:mb-8 md:mb-10">
          {/* Navigation Buttons */}
          {shoes.length > ITEMS_PER_PAGE && (
            <div className="flex items-center justify-between mb-6 sm:mb-8">
              {/* Previous Button */}
            <button 
              onClick={handlePrevPage}
              disabled={currentPage === 0}
                className={`w-8 h-8 sm:w-8 sm:h-8 bg-white rounded-full
                  flex items-center justify-center border border-black sm:border-2
                  shadow-md sm:shadow-lg
                ${currentPage === 0 
                  ? 'opacity-40 cursor-not-allowed' 
                  : 'hover:scale-105 hover:shadow-lg cursor-pointer'}
                  transition-all duration-200`}
              >
                <FaArrowLeft className={`text-black text-base sm:text-xl
                  ${currentPage === 0 ? 'opacity-50' : 'opacity-100'}`} 
              />
            </button>

              {/* Next Button */}
            <button 
              onClick={handleNextPage}
              disabled={currentPage === totalPages - 1}
                className={`w-8 h-8 sm:w-8 sm:h-8 bg-white rounded-full
                  flex items-center justify-center border border-black sm:border-2
                  shadow-md sm:shadow-lg
                ${currentPage === totalPages - 1 
                  ? 'opacity-40 cursor-not-allowed' 
                  : 'hover:scale-105 hover:shadow-lg cursor-pointer'}
                  transition-all duration-200`}
              >
                <FaArrowLeft className={`text-black text-base sm:text-xl rotate-180
                  ${currentPage === totalPages - 1 ? 'opacity-50' : 'opacity-100'}`} 
              />
            </button>
          </div>
        )}

        {/* Title */}
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-black mt-4 sm:mt-0">Shoes</h1>
        </div>

        {/* Grid Layout - Optimized for mobile */}
        {loading ? (
          <LoadingScreen text="Loading products..." bgClassName="bg-transparent" />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 lg:gap-6">
            {pageItems.map((shoe) => (
              <ShoeCard key={shoe.id} shoe={shoe} />
            ))}
          </div>
        )}
      </div>
    </div>
    </>
  );
};

export default StorePage;