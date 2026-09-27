import { useLocation, useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import { useState, useEffect, useMemo } from 'react';
import ImagePlaceholder from '~assets/img/img-gitanu-png.png';
import { formatCurrencySync, formatFrw, getSelectedCurrency } from '~components/CurrencySelector';
import ArtworkDetailLayout from '~components/gallery/ArtworkDetailLayout';
import ArtworkFullscreenModal from '~components/gallery/ArtworkFullscreenModal';
import { extractGalleryImageUrls, DEFAULT_IMAGE_BASE } from '~utils/galleryImages';
import { useAuth } from '~contexts/AuthContext';
import { navigateToCheckout } from '~utils/checkoutAuth';
import { API_BASE_URL, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';

const Buy = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const urlParams = new URLSearchParams(location.search);
  const artworkIdFromQuery = urlParams.get('id');
  const [artwork, setArtwork] = useState(location.state?.artwork || null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedCurrency, setSelectedCurrency] = useState('RWF');
  const [convertedPrice, setConvertedPrice] = useState('');

  const images = useMemo(() => extractGalleryImageUrls(artwork), [artwork]);

  useEffect(() => {
    setCurrentImageIndex(0);
  }, [artwork?.id]);

  useEffect(() => {
    const fetchArtworkById = async (id) => {
      try {
        const res = await fetch(`${API_BASE_URL}/gallery/${id}`);
        if (!res.ok) throw new Error('Failed to fetch artwork');
        const data = await res.json();
        setArtwork({ ...data, imageBase: DEFAULT_IMAGE_BASE });
      } catch (e) {
        console.error('Error fetching artwork by id', e);
        navigate('/artgallery');
      }
    };
    if (!artwork && artworkIdFromQuery) {
      fetchArtworkById(artworkIdFromQuery);
    }
  }, [artwork, artworkIdFromQuery, navigate]);

  useEffect(() => {
    const updateCurrency = () => {
      const currency = getSelectedCurrency();
      setSelectedCurrency(currency);

      if (artwork?.price) {
        const priceNum = parseFloat(String(artwork.price).replace(/,/g, '')) || 200000;
        setConvertedPrice(formatCurrencySync(priceNum, currency));
      } else {
        setConvertedPrice(formatCurrencySync(200000, currency));
      }
    };

    updateCurrency();
    window.addEventListener('currency:updated', updateCurrency);
    return () => window.removeEventListener('currency:updated', updateCurrency);
  }, [artwork?.price]);

  if (!artwork) return null;

  const displayImages = images.length ? images : [ImagePlaceholder];
  const priceRwf = artwork?.price ? formatFrw(artwork.price) : '200,000FRW';

  const handlePayNow = () => {
    const priceValue = parseFloat(String(artwork?.price || 200000).replace(/,/g, '')) || 200000;

    const cartData = {
      items: [
        {
          id: artwork?.id,
          product_id: artwork?.id,
          name: artwork?.title || artwork?.name || 'Artwork',
          product_name: artwork?.title || artwork?.name || 'Artwork',
          price: priceValue,
          unit_price: priceValue,
          quantity: 1,
          image: displayImages[0],
          product_image: displayImages[0],
          description: artwork?.description || '',
          product_description: artwork?.description || '',
          material: artwork?.material || artwork?.mediums || artwork?.medium_description || '',
          size: artwork?.size || '',
          washable: artwork?.washable ?? false,
          details: {
            material: artwork?.material || artwork?.mediums || artwork?.medium_description || '',
            size: artwork?.size || '',
            washable: artwork?.washable ?? false,
          },
        },
      ],
      subtotal: priceValue,
      shipping: 0,
      total: priceValue,
      itemCount: 1,
    };

    navigateToCheckout(navigate, isAuthenticated, {
      cartData,
      source: 'gallery',
      fromGallery: true,
      productDetails: {
        id: artwork?.id,
        name: artwork?.title || artwork?.name || 'Artwork',
        description: artwork?.description || '',
        details: {
          material: artwork?.material || artwork?.mediums || artwork?.medium_description || '',
          size: artwork?.size || '',
          washable: artwork?.washable ?? false,
        },
        price: artwork?.price || '200000',
        images: {
          mainImage: displayImages[0],
          additionalImages: displayImages,
        },
        currentImageIndex: 0,
      },
    });
  };

  const openFullscreenAt = (slideIndex) => {
    if (!displayImages.length) return;
    const safe = Math.min(Math.max(0, slideIndex), displayImages.length - 1);
    setCurrentImageIndex(safe);
    setIsFullscreen(true);
  };

  const priceFooter = (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 lg:gap-4 border-t border-gray-200 pt-4">
      <div className="guze-print-price flex flex-col items-center w-full sm:w-auto text-center gap-1">
        {selectedCurrency !== 'RWF' ? (
          <>
            <span className="text-sm sm:text-base lg:text-lg text-gray-600 line-through">{priceRwf}</span>
            <span className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-bold text-gray-900">
              {convertedPrice || priceRwf}
            </span>
          </>
        ) : (
          <span className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-bold text-gray-900">{priceRwf}</span>
        )}
      </div>

      <button
        type="button"
        onClick={handlePayNow}
        className="bg-accent text-white px-8 lg:px-12 py-2 lg:py-3 rounded-xl
          text-lg sm:text-xl lg:text-2xl font-bold hover:brightness-95 transition-all duration-200
          shadow-lg hover:shadow-xl active:scale-[0.98] w-full sm:w-auto"
      >
        PAY NOW
      </button>
    </div>
  );

  return (
    <div className="bg-[#FEF7DD] min-h-screen pt-4 sm:pt-8 md:pt-12 pb-24 sm:pb-8 px-4 md:px-6">
      <div className="max-w-[1440px] mx-auto w-full">
        <div className="flex items-center justify-between mb-4 mt-20 sm:mt-10 sm:mb-6">
          <button
            type="button"
            onClick={() => navigate('/artgallery')}
            className="w-8 h-8 bg-white rounded-full flex items-center justify-center
              border border-black shadow-md hover:shadow-lg transition-all duration-200 active:scale-95"
          >
            <FaArrowLeft className="text-black text-lg" />
          </button>
          <div className="w-8" />
        </div>

        <div className="w-full bg-white rounded-2xl p-4 sm:p-6 lg:p-8 shadow-[0_10px_30px_rgb(0,0,0,0.12)] overflow-hidden">
          <ArtworkDetailLayout
            title={artwork?.title || artwork?.name || 'Artwork'}
            description={artwork?.description}
            mediums={artwork?.mediums || artwork?.medium_description}
            artist={artwork?.artist}
            images={images}
            placeholder={ImagePlaceholder}
            imageFit="contain"
            onSlideClick={displayImages.length ? openFullscreenAt : undefined}
            currentImageIndex={currentImageIndex}
            onIndexChange={setCurrentImageIndex}
            footer={priceFooter}
          />
        </div>
      </div>

      <ArtworkFullscreenModal
        isOpen={isFullscreen}
        onClose={() => setIsFullscreen(false)}
        images={displayImages}
        title={artwork?.title || artwork?.name || 'Artwork'}
        currentIndex={currentImageIndex}
        onIndexChange={setCurrentImageIndex}
      />
    </div>
  );
};

export default Buy;
