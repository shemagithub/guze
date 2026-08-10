import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import PropTypes from 'prop-types';
import { toast } from 'react-hot-toast';
import ArtworkDetailLayout from '~components/gallery/ArtworkDetailLayout';
import ArtworkFullscreenModal from '~components/gallery/ArtworkFullscreenModal';
import ImagePlaceholder from '~assets/img/img-gitanu-png.png';
import { extractGalleryImageUrls, DEFAULT_IMAGE_BASE } from '~utils/galleryImages';
import { isPrintAvailable } from '~utils/galleryPrint';
import LoadingScreen from '~components/LoadingScreen';
import Seo from '~components/SEO/Seo';
import { API_BASE_URL, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';

import {
  addToGuestCart,
  removeFromGuestCart,
  addToGuestWishlist,
  removeFromGuestWishlist,
} from '~utils/guestStorage';
import { useAuth } from '~contexts/AuthContext';

const normalizeArtwork = (artwork) => ({
  ...artwork,
  imageBase: DEFAULT_IMAGE_BASE,
  title: artwork?.title || artwork?.name || 'Artwork',
  name: artwork?.title || artwork?.name || 'Artwork',
  description: artwork?.description || '',
  mediums: artwork?.medium_description || artwork?.mediums || '',
  medium_description: artwork?.medium_description || artwork?.mediums || '',
  artist: artwork?.artist || 'Unknown Artist',
  price: artwork?.price || 200000,
});

const getArtworkImages = (artwork) => extractGalleryImageUrls(artwork);

const ITEMS_PER_PAGE = 5;

const ArtworkCard = ({ artwork }) => {
  const navigate = useNavigate();
  const { isAuthenticated, token: authToken } = useAuth();
  
  const images = useMemo(() => getArtworkImages(artwork), [artwork]);
  const [isFav, setIsFav] = useState(false);
  const [isInCart, setIsInCart] = useState(false);
  const [isFavLoading, setIsFavLoading] = useState(false);
  const [isCartLoading, setIsCartLoading] = useState(false);
  
  // Initialize state with safe defaults
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  useEffect(() => {
    setCurrentImageIndex(0);
  }, [artwork.id]);

  useEffect(() => {
    const onCartOrWishlist = () => {
      try {
        const cachedW = JSON.parse(localStorage.getItem('wishlist_ids') || '[]');
        setIsFav(Array.isArray(cachedW) && cachedW.includes(artwork.id));
        const cachedC = JSON.parse(localStorage.getItem('cart_ids') || '[]');
        setIsInCart(Array.isArray(cachedC) && cachedC.includes(artwork.id));
      } catch {}
    };
    window.addEventListener('cart:updated', onCartOrWishlist);
    window.addEventListener('wishlist:updated', onCartOrWishlist);
    return () => {
      window.removeEventListener('cart:updated', onCartOrWishlist);
      window.removeEventListener('wishlist:updated', onCartOrWishlist);
    };
  }, [artwork.id]);

  // Initialize wishlist/cart state from cache
  useEffect(() => {
    try {
      const cachedW = JSON.parse(localStorage.getItem('wishlist_ids') || '[]');
      setIsFav(Array.isArray(cachedW) && cachedW.includes(artwork.id));
      const cachedC = JSON.parse(localStorage.getItem('cart_ids') || '[]');
      setIsInCart(Array.isArray(cachedC) && cachedC.includes(artwork.id));
    } catch {}
  }, [artwork.id]);

  const toggleFavorite = async () => {
    if (!isAuthenticated()) {
      if (isFavLoading) return;
      setIsFavLoading(true);
      try {
        if (isFav) {
          removeFromGuestWishlist(artwork.id);
          setIsFav(false);
          toast.success('Removed from wishlist');
        } else {
          addToGuestWishlist(artwork.id);
          setIsFav(true);
          toast.success('Added to wishlist');
        }
      } finally {
        setIsFavLoading(false);
      }
      return;
    }
    try {
      if (isFavLoading) return;
      setIsFavLoading(true);
      if (isFav) {
        const res = await fetch(`${API_BASE_URL}/wishlist/${artwork.id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${authToken}` }
        });
        if (!res.ok) throw new Error('Failed');
        setIsFav(false);
        try {
          const cached = JSON.parse(localStorage.getItem('wishlist_ids') || '[]');
          localStorage.setItem('wishlist_ids', JSON.stringify((cached || []).filter((id) => id !== artwork.id)));
        } catch {}
        try { window.dispatchEvent(new Event('wishlist:updated')); } catch {}
        toast.success('Removed from wishlist');
      } else {
        const res = await fetch(`${API_BASE_URL}/wishlist`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${authToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId: artwork.id })
        });
        if (!res.ok) throw new Error('Failed');
        setIsFav(true);
        try {
          const cached = JSON.parse(localStorage.getItem('wishlist_ids') || '[]');
          const setArr = new Set([...(Array.isArray(cached) ? cached : []), artwork.id]);
          localStorage.setItem('wishlist_ids', JSON.stringify(Array.from(setArr)));
        } catch {}
        try { window.dispatchEvent(new Event('wishlist:updated')); } catch {}
        toast.success('Added to wishlist');
      }
    } catch (e) {
      console.error('Wishlist toggle error', e);
      toast.error('Failed to update wishlist');
    } finally {
      setIsFavLoading(false);
    }
  };

  const handleAddToCart = async () => {
    if (!isAuthenticated()) {
      if (isCartLoading) return;
      setIsCartLoading(true);
      try {
        if (isInCart) {
          removeFromGuestCart(artwork.id);
          setIsInCart(false);
          toast.success('Removed from cart');
        } else {
          addToGuestCart(artwork.id, 1);
          setIsInCart(true);
          toast.success('Added to cart');
        }
      } finally {
        setIsCartLoading(false);
      }
      return;
    }
    try {
      if (isCartLoading) return;
      setIsCartLoading(true);
      if (isInCart) {
        const res = await fetch(`${API_BASE_URL}/cart/${artwork.id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${authToken}` }
        });
        if (!res.ok) throw new Error('Failed');
        setIsInCart(false);
        try {
          const cached = JSON.parse(localStorage.getItem('cart_ids') || '[]');
          const next = (cached || []).filter((id) => id !== artwork.id);
          localStorage.setItem('cart_ids', JSON.stringify(next));
        } catch {}
        try { window.dispatchEvent(new Event('cart:updated')); } catch {}
        toast.success('Removed from cart');
      } else {
        const res = await fetch(`${API_BASE_URL}/cart`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${authToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId: artwork.id, quantity: 1 })
        });
        if (!res.ok) throw new Error('Failed');
        setIsInCart(true);
        try {
          const cached = JSON.parse(localStorage.getItem('cart_ids') || '[]');
          const setArr = new Set([...(Array.isArray(cached) ? cached : []), artwork.id]);
          localStorage.setItem('cart_ids', JSON.stringify(Array.from(setArr)));
        } catch {}
        try { window.dispatchEvent(new Event('cart:updated')); } catch {}
        toast.success('Added to cart');
      }
    } catch (e) {
      console.error('Add to cart error', e);
      toast.error('Failed to update cart');
    } finally {
      setIsCartLoading(false);
    }
  };
  
  const handleBuyClick = (e) => {
    e?.stopPropagation?.();
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login', { state: { from: '/artgallery', intent: 'purchase', artworkId: artwork?.id } });
      return;
    }
    const normalized = normalizeArtwork(artwork);
    navigate(artwork?.id != null ? `/buy?id=${artwork.id}` : '/buy', { state: { artwork: normalized } });
  };

  const handlePrintClick = (e) => {
    e?.stopPropagation?.();
    const normalized = normalizeArtwork(artwork);
    navigate(artwork?.id != null ? `/print?id=${artwork.id}` : '/print', { state: { artwork: normalized } });
  };

  const actionButtons = (
    <div className="flex flex-wrap gap-2 sm:gap-4 items-center">
      <button
        type="button"
        onClick={handleBuyClick}
        className="text-sm sm:text-xl lg:text-2xl font-bold text-white bg-accent px-5 sm:px-8 py-2 sm:py-3 rounded-full hover:brightness-95 transition-all shadow-md"
      >
        BUY NOW
      </button>
      {isPrintAvailable(artwork) && (
      <button
        type="button"
        onClick={handlePrintClick}
        className="border-2 border-primary text-primary px-5 sm:px-8 py-2 sm:py-3 rounded-full text-sm sm:text-lg font-semibold hover:bg-primary hover:text-white transition-colors"
      >
        PRINT
      </button>
      )}
      <button
        type="button"
        onClick={handleAddToCart}
        title={isInCart ? 'Remove from Cart' : 'Add to Cart'}
        disabled={isCartLoading}
        className={`${isInCart ? 'bg-primary text-white border-primary' : 'bg-secondary text-primary border-primary/30'} border rounded-full p-2.5 transition-colors disabled:opacity-50`}
      >
        <svg className="w-5 h-5 sm:w-6 sm:h-6" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2 9h14l-2-9M9 21a2 2 0 100-4 2 2 0 000 4zm6 0a2 2 0 100-4 2 2 0 000 4z" fill={isInCart ? '#ffffff' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <button
        type="button"
        onClick={toggleFavorite}
        title={isFav ? 'Remove from Wishlist' : 'Add to Wishlist'}
        disabled={isFavLoading}
        className={`${isFav ? 'bg-primary text-white border-primary' : 'bg-secondary text-primary border-primary/30'} border rounded-full p-2.5 transition-colors disabled:opacity-50`}
      >
        <svg className="w-5 h-5 sm:w-6 sm:h-6" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 6 4 4 6.5 4 8.04 4 9.54 4.81 10.35 6.09 11.16 4.81 12.66 4 14.2 4 16.7 4 18.7 6 18.7 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill={isFav ? '#ffffff' : 'none'} stroke="currentColor" strokeWidth="2"/>
        </svg>
      </button>
    </div>
  );

  const normalized = normalizeArtwork(artwork);

  const openFullscreenAt = (slideIndex) => {
    if (!images.length) return;
    const safe = Math.min(Math.max(0, slideIndex), images.length - 1);
    setCurrentImageIndex(safe);
    setIsFullscreen(true);
  };

  return (
    <>
      <div className="mb-8 sm:mb-12 bg-white rounded-2xl p-4 sm:p-6 lg:p-8 shadow-[0_10px_30px_rgb(0,0,0,0.12)]">
        <ArtworkDetailLayout
          title={normalized.title}
          description={normalized.description}
          mediums={normalized.medium_description || normalized.mediums}
          artist={normalized.artist}
          images={images}
          placeholder={ImagePlaceholder}
          imageFit="cover"
          onSlideClick={images.length ? openFullscreenAt : undefined}
          currentImageIndex={currentImageIndex}
          onIndexChange={setCurrentImageIndex}
          footer={actionButtons}
        />
      </div>

      <ArtworkFullscreenModal
        isOpen={isFullscreen}
        onClose={() => setIsFullscreen(false)}
        images={images}
        title={normalized.title}
        currentIndex={currentImageIndex}
        onIndexChange={setCurrentImageIndex}
      />
    </>
  );
};

// Add PropTypes for ArtworkCard
ArtworkCard.propTypes = {
  artwork: PropTypes.shape({
    id: PropTypes.number.isRequired,
    title: PropTypes.string.isRequired,
    description: PropTypes.string,
    medium_description: PropTypes.string,
    artist: PropTypes.string,
    price: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    frontimage: PropTypes.string,
    image1: PropTypes.string,
    image2: PropTypes.string,
    image3: PropTypes.string,
    image4: PropTypes.string,
  }).isRequired,
};

const ArtGalleryPage = () => {
  const [artworks, setArtworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(0);
  
  // Fetch artworks from backend
  useEffect(() => {
    const fetchArtworks = async () => {
      try {
        setLoading(true);
        const response = await fetch(`${API_BASE_URL}/gallery`);
        if (!response.ok) {
          throw new Error('Failed to fetch artworks');
        }
        const data = await response.json();
        setArtworks(data);
      } catch (err) {
        console.error('Error fetching artworks:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchArtworks();
  }, []);

  const totalPages = Math.ceil(artworks.length / ITEMS_PER_PAGE);

  const handleNextPage = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages - 1));
  };

  const handlePrevPage = () => {
    setCurrentPage(prev => Math.max(prev - 1, 0));
  };

  const getCurrentPageItems = () => {
    const start = currentPage * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    return artworks.slice(start, end);
  };

  return (
    <>
    <Seo
      title="Art Gallery"
      description="Explore the GUZE art gallery — original artworks, prints, and creative pieces from talented artists in Kigali, Rwanda."
      path="/artgallery"
      breadcrumbs={[
        { name: 'Home', path: '/' },
        { name: 'Art Gallery' },
      ]}
    />
    <div className="bg-[#FEF7DD] min-h-screen pt-20 sm:pt-24 md:pt-28 pb-8 sm:pb-12">
      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-12">
        {/* Header with Navigation */}
        <div className="mb-6 sm:mb-8 md:mb-10">
          {/* Page Navigation */}
          {!loading && !error && artworks.length > ITEMS_PER_PAGE && (
            <div className="relative flex items-center justify-between mb-6 sm:mb-8">
              {/* Navigation buttons - Smaller on mobile */}
              <button 
                onClick={handlePrevPage}
                disabled={currentPage === 0}
                className={`absolute left-0 w-8 h-8 sm:w-8 sm:h-8 bg-white rounded-full
                  flex items-center justify-center border-2 border-black
                  ${currentPage === 0 
                    ? 'opacity-40 cursor-not-allowed' 
                    : 'hover:scale-105 hover:shadow-lg cursor-pointer'}
                  transition-all duration-300`}
              >
                <FaArrowLeft className={`text-black text-base sm:text-lg
                  ${currentPage === 0 ? 'opacity-50' : 'opacity-100'}`} 
                />
              </button>

              {/* Next Button - Right Side */}
              <button 
                onClick={handleNextPage}
                disabled={currentPage === totalPages - 1}
                className={`absolute right-0 w-8 h-8 bg-white rounded-full
                  flex items-center justify-center border-2 border-black
                  ${currentPage === totalPages - 1 
                    ? 'opacity-40 cursor-not-allowed' 
                    : 'hover:scale-105 hover:shadow-lg cursor-pointer'}
                  transition-all duration-300`}
              >
                <FaArrowLeft 
                  className={`text-black text-lg rotate-180
                    ${currentPage === totalPages - 1 ? 'opacity-50' : 'opacity-100'}
                  `} 
                />
              </button>
            </div>
          )}
          <div className="flex justify-start">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#030303] mt-4 sm:mt-0 
              mb-2 sm:mb-0 sm:normal-case">
              Art gallery
            </h1>
          </div>
        </div>

        {/* Gallery Container */}
        <div className="relative">
          {loading ? (
            <LoadingScreen text="Loading artworks..." bgClassName="bg-transparent" />
          ) : error ? (
            <div className="flex justify-center items-center py-20">
              <div className="text-xl text-red-600">Error: {error}</div>
            </div>
          ) : artworks.length === 0 ? (
            <div className="flex justify-center items-center py-20">
              <div className="text-xl text-gray-600">No artworks found</div>
            </div>
          ) : (
            <div className="space-y-8 sm:space-y-10">
              {getCurrentPageItems().map((artwork) => (
                <ArtworkCard key={artwork.id} artwork={artwork} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
    </>
  );
};

export default ArtGalleryPage;