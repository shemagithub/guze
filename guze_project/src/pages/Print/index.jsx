import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import SwipeableImageGallery from '~components/gallery/SwipeableImageGallery';
import ImagePlaceholder from '~assets/img/img-gitanu-png.png';
import {
  formatCurrencySync,
  formatFrw,
  getSelectedCurrency,
  currencies,
} from '~components/CurrencySelector';
import { extractGalleryImageUrls, DEFAULT_IMAGE_BASE } from '~utils/galleryImages';
import { resolvePrintConfig } from '~utils/galleryPrint';
import { useAuth } from '~contexts/AuthContext';
import { navigateToCheckout } from '~utils/checkoutAuth';
import { API_BASE_URL } from '~config/api';

const Print = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const urlParams = new URLSearchParams(location.search);
  const artworkIdFromQuery = urlParams.get('id');

  const [artwork, setArtwork] = useState(location.state?.artwork || null);
  const [selectedSizeId, setSelectedSizeId] = useState('');
  const [framed, setFramed] = useState(false);
  const [canvas, setCanvas] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedCurrency, setSelectedCurrency] = useState(() => getSelectedCurrency());

  useEffect(() => {
    const handleCurrencyUpdate = () => setSelectedCurrency(getSelectedCurrency());
    window.addEventListener('currency:updated', handleCurrencyUpdate);
    return () => window.removeEventListener('currency:updated', handleCurrencyUpdate);
  }, []);

  const formatDisplayPrice = (amountRwf) => {
    if (selectedCurrency === 'RWF') return formatFrw(amountRwf);
    return formatCurrencySync(amountRwf, selectedCurrency);
  };

  useEffect(() => {
    if (artwork || !artworkIdFromQuery) return;
    const fetchArtwork = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/gallery/${artworkIdFromQuery}`);
        if (!res.ok) throw new Error('Failed to load artwork');
        const data = await res.json();
        setArtwork({ ...data, imageBase: DEFAULT_IMAGE_BASE });
      } catch {
        navigate('/artgallery');
      }
    };
    fetchArtwork();
  }, [artwork, artworkIdFromQuery, navigate]);

  const printConfig = useMemo(() => resolvePrintConfig(artwork), [artwork]);
  const enabledSizes = printConfig.sizes;

  useEffect(() => {
    if (enabledSizes.length === 0) return;
    if (!enabledSizes.some((s) => s.id === selectedSizeId)) {
      setSelectedSizeId(enabledSizes[0].id);
    }
  }, [enabledSizes, selectedSizeId]);

  useEffect(() => {
    if (!artwork) return;
    if (!printConfig.available) {
      navigate(artworkIdFromQuery ? `/buy?id=${artworkIdFromQuery}` : '/artgallery');
    }
  }, [artwork, printConfig.available, artworkIdFromQuery, navigate]);

  const images = useMemo(() => extractGalleryImageUrls(artwork), [artwork]);

  useEffect(() => {
    setCurrentImageIndex(0);
  }, [artwork?.id]);

  const selectedSize = enabledSizes.find((s) => s.id === selectedSizeId) || enabledSizes[0];

  const totalRwf = useMemo(() => {
    const base = Number(selectedSize?.price_rwf) || 0;
    return (
      base +
      (framed ? printConfig.framedExtraRwf : 0) +
      (canvas ? printConfig.canvasExtraRwf : 0)
    );
  }, [selectedSize, framed, canvas, printConfig.framedExtraRwf, printConfig.canvasExtraRwf]);

  const handleOrderNow = () => {
    if (!selectedSize) return;
    const options = [
      `Print size: ${selectedSize.label} (${formatFrw(selectedSize.price_rwf)})`,
      framed ? `Framed (+${formatFrw(printConfig.framedExtraRwf)})` : null,
      canvas ? `Canvas (+${formatFrw(printConfig.canvasExtraRwf)})` : null,
    ]
      .filter(Boolean)
      .join(', ');

    const cartData = {
      items: [
        {
          id: `print-${artwork?.id}-${selectedSize.id}`,
          product_id: artwork?.id,
          name: `${artwork?.title || 'Artwork'} — Print copy`,
          product_name: `${artwork?.title || 'Artwork'} — Print copy`,
          price: totalRwf,
          unit_price: totalRwf,
          quantity: 1,
          image: images[0] || ImagePlaceholder,
          product_image: images[0] || ImagePlaceholder,
          description: options,
          product_description: options,
          material: 'Print',
          size: selectedSize.label,
          details: { material: 'Print', size: selectedSize.label, framed, canvas },
        },
      ],
      subtotal: totalRwf,
      shipping: 0,
      total: totalRwf,
      itemCount: 1,
    };

    navigateToCheckout(navigate, isAuthenticated, {
      cartData,
      source: 'print',
      fromGallery: true,
      isPrintOrder: true,
      productDetails: {
        id: artwork?.id,
        name: artwork?.title,
        description: options,
        price: String(totalRwf),
        images: {
          mainImage: images[0],
          additionalImages: images,
        },
      },
    });
  };

  if (!artwork || !printConfig.available || enabledSizes.length === 0) return null;

  const currencyName = currencies.find((c) => c.code === selectedCurrency)?.name;

  return (
    <div className="bg-secondary min-h-screen pt-20 sm:pt-24 pb-10 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <button
          type="button"
          onClick={() => navigate('/artgallery')}
          className="mb-4 flex h-9 w-9 items-center justify-center rounded-full border border-primary bg-white shadow-sm"
          aria-label="Back to gallery"
        >
          <FaArrowLeft className="text-primary" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch bg-white rounded-2xl p-4 sm:p-6 shadow-guze">
          <div className="flex flex-col min-h-[320px] lg:min-h-full">
            <SwipeableImageGallery
              images={images}
              title={artwork.title}
              placeholder={ImagePlaceholder}
              className="flex-1 min-h-[300px] lg:min-h-[480px]"
              currentIndex={currentImageIndex}
              onIndexChange={setCurrentImageIndex}
            />
            {images.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                {images.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setCurrentImageIndex(i)}
                    className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 touch-manipulation ${
                      i === currentImageIndex ? 'border-primary ring-2 ring-primary/30' : 'border-primary/20 opacity-80'
                    }`}
                  >
                    <img src={src} alt="" className="h-full w-full object-cover pointer-events-none" draggable={false} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between gap-6 lg:pl-2">
            <div className="space-y-5">
              <h1 className="text-2xl sm:text-3xl font-bold text-primary">{artwork.title}</h1>

              <div className="space-y-2 text-sm sm:text-base text-gray-700 border-l-4 border-accent pl-4">
                <p>{printConfig.disclaimer}</p>
                <p className="text-gray-500">Shipping calculated at checkout.</p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                  Print size
                  {selectedCurrency !== 'RWF' && currencyName ? ` (${selectedCurrency})` : ''}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {enabledSizes.map((size) => (
                    <button
                      key={size.id}
                      type="button"
                      onClick={() => setSelectedSizeId(size.id)}
                      className={`rounded-xl border-2 px-2 py-3 text-center transition-all ${
                        selectedSizeId === size.id
                          ? 'border-primary bg-primary/10 text-primary font-bold'
                          : 'border-gray-200 hover:border-primary/40'
                      }`}
                    >
                      <span className="block text-sm sm:text-base font-bold leading-tight">
                        {formatDisplayPrice(size.price_rwf)}
                      </span>
                      {selectedCurrency !== 'RWF' && (
                        <span className="block text-[10px] text-gray-400 line-through mt-0.5">
                          {formatFrw(size.price_rwf)}
                        </span>
                      )}
                      <span className="block text-xs text-gray-500 mt-1">{size.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={framed}
                    onChange={(e) => setFramed(e.target.checked)}
                    className="h-4 w-4 rounded text-primary focus:ring-primary"
                  />
                  <span className="text-sm text-gray-800">
                    Framed{' '}
                    <span className="text-gray-500">
                      (+ {formatDisplayPrice(printConfig.framedExtraRwf)})
                    </span>
                  </span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={canvas}
                    onChange={(e) => setCanvas(e.target.checked)}
                    className="h-4 w-4 rounded text-primary focus:ring-primary"
                  />
                  <span className="text-sm text-gray-800">
                    Canvas{' '}
                    <span className="text-gray-500">
                      (+ {formatDisplayPrice(printConfig.canvasExtraRwf)})
                    </span>
                  </span>
                </label>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-4 pt-2">
              <div className="guze-print-price text-center sm:text-left">
                <span className="block text-xs text-gray-500 mb-0.5">Total</span>
                <span className="text-2xl sm:text-3xl font-bold text-primary">
                  {formatDisplayPrice(totalRwf)}
                </span>
                {selectedCurrency !== 'RWF' && (
                  <span className="block text-xs text-gray-400 mt-0.5">
                    {formatFrw(totalRwf)} · {currencyName}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleOrderNow}
                className="guze-btn-order w-full sm:w-auto shrink-0"
              >
                ORDER NOW
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Print;
