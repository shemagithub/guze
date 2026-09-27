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
    <div className="bg-[#FEF7DD] min-h-screen pt-16 sm:pt-20 md:pt-24 pb-24 sm:pb-12 px-4 md:px-6">
      <div className="mx-auto w-full max-w-[1440px]">
        <button
          type="button"
          onClick={() => navigate('/artgallery')}
          className="mb-4 flex h-9 w-9 items-center justify-center rounded-full border border-black/20 bg-white shadow-md hover:shadow-lg transition-all active:scale-95"
          aria-label="Back to gallery"
        >
          <FaArrowLeft className="text-[#2c2c6c]" />
        </button>

        <div className="grid w-full min-w-0 grid-cols-1 items-stretch gap-6 overflow-hidden rounded-2xl bg-white p-4 shadow-[0_10px_30px_rgb(0,0,0,0.12)] sm:p-6 lg:grid-cols-2 lg:gap-8 lg:p-8">
          <div className="flex min-h-[320px] min-w-0 flex-col overflow-hidden lg:min-h-full">
            <SwipeableImageGallery
              images={images}
              title={artwork.title}
              placeholder={ImagePlaceholder}
              imageFit="contain"
              className="min-h-[320px] flex-1 lg:min-h-[560px] xl:min-h-[600px]"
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
                      i === currentImageIndex ? 'border-[#2c2c6c] ring-2 ring-[#2c2c6c]/30' : 'border-[#2c2c6c]/20 opacity-80'
                    }`}
                  >
                    <img src={src} alt="" className="h-full w-full object-cover pointer-events-none" draggable={false} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-col justify-between gap-6 overflow-hidden lg:pl-2">
            <div className="min-w-0 space-y-5">
              <h1 className="break-words text-2xl font-bold text-[#2c2c6c] sm:text-3xl lg:text-4xl">{artwork.title}</h1>

              <div className="space-y-2 border-l-4 border-[#FFA500] pl-4 text-sm text-gray-700 sm:text-base">
                <p className="break-words">{printConfig.disclaimer}</p>
                <p className="text-gray-500">Shipping calculated at checkout.</p>
              </div>

              <div className="min-w-0">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Print size
                  {selectedCurrency !== 'RWF' && currencyName ? ` (${selectedCurrency})` : ''}
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5">
                  {enabledSizes.map((size) => (
                    <button
                      key={size.id}
                      type="button"
                      onClick={() => setSelectedSizeId(size.id)}
                      className={`min-w-0 rounded-xl border-2 px-1.5 py-3 text-center transition-all sm:px-2 ${
                        selectedSizeId === size.id
                          ? 'border-[#2c2c6c] bg-[#2c2c6c]/10 font-bold text-[#2c2c6c]'
                          : 'border-gray-200 bg-white hover:border-[#2c2c6c]/40'
                      }`}
                    >
                      <span className="block truncate text-xs font-bold leading-tight sm:text-sm md:text-base">
                        {formatDisplayPrice(size.price_rwf)}
                      </span>
                      {selectedCurrency !== 'RWF' && (
                        <span className="mt-0.5 block truncate text-[10px] text-gray-400 line-through">
                          {formatFrw(size.price_rwf)}
                        </span>
                      )}
                      <span className="mt-1 block truncate text-[11px] text-gray-500 sm:text-xs">{size.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={framed}
                    onChange={(e) => setFramed(e.target.checked)}
                    className="h-4 w-4 shrink-0 rounded text-[#2c2c6c] focus:ring-[#2c2c6c]"
                  />
                  <span className="min-w-0 text-sm text-gray-800">
                    Framed{' '}
                    <span className="text-gray-500">
                      (+ {formatDisplayPrice(printConfig.framedExtraRwf)})
                    </span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={canvas}
                    onChange={(e) => setCanvas(e.target.checked)}
                    className="h-4 w-4 shrink-0 rounded text-[#2c2c6c] focus:ring-[#2c2c6c]"
                  />
                  <span className="min-w-0 text-sm text-gray-800">
                    Canvas{' '}
                    <span className="text-gray-500">
                      (+ {formatDisplayPrice(printConfig.canvasExtraRwf)})
                    </span>
                  </span>
                </label>
              </div>
            </div>

            <div className="mt-2 flex min-w-0 flex-col items-stretch justify-between gap-4 border-t border-gray-100 pt-2 sm:flex-row sm:items-end">
              <div className="rounded-2xl bg-[#FEF7DD] px-4 py-3 text-center sm:min-w-[160px] sm:text-left">
                <span className="mb-0.5 block text-xs text-gray-500">Total</span>
                <span className="text-2xl font-bold text-[#2c2c6c] sm:text-3xl">
                  {formatDisplayPrice(totalRwf)}
                </span>
                {selectedCurrency !== 'RWF' && (
                  <span className="mt-0.5 block text-xs text-gray-400">
                    {formatFrw(totalRwf)} · {currencyName}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleOrderNow}
                className="guze-btn-order w-full min-w-[180px] shrink-0 sm:w-auto"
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
