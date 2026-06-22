import { API_BASE_URL, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import SwipeableImageGallery from '~components/gallery/SwipeableImageGallery';
import ImagePlaceholder from '~assets/img/img-gitanu-png.png';
import { formatFrw } from '~components/CurrencySelector';
import { extractGalleryImageUrls, DEFAULT_IMAGE_BASE } from '~utils/galleryImages';
import { useAuth } from '~contexts/AuthContext';
import { navigateToCheckout } from '~utils/checkoutAuth';

const PRINT_SIZES = [
  { id: '39', label: 'Standard', price: 39 },
  { id: '59', label: 'Medium', price: 59 },
  { id: '109', label: 'Large', price: 109 },
  { id: '139', label: 'Extra large', price: 139 },
];

const FRAMED_ADD_USD = 30;
const CANVAS_ADD_USD = 60;
const USD_TO_RWF = 1300;

const toRwf = (usd) => Math.round(usd * USD_TO_RWF);

const Print = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const urlParams = new URLSearchParams(location.search);
  const artworkIdFromQuery = urlParams.get('id');

  const [artwork, setArtwork] = useState(location.state?.artwork || null);
  const [selectedSize, setSelectedSize] = useState('39');
  const [framed, setFramed] = useState(false);
  const [canvas, setCanvas] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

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

  const images = useMemo(() => extractGalleryImageUrls(artwork), [artwork]);

  useEffect(() => {
    setCurrentImageIndex(0);
  }, [artwork?.id]);

  const totalUsd = useMemo(() => {
    const base = PRINT_SIZES.find((s) => s.id === selectedSize)?.price ?? 39;
    return base + (framed ? FRAMED_ADD_USD : 0) + (canvas ? CANVAS_ADD_USD : 0);
  }, [selectedSize, framed, canvas]);

  const totalRwf = toRwf(totalUsd);

  const handleOrderNow = () => {
    const sizeLabel = PRINT_SIZES.find((s) => s.id === selectedSize)?.label ?? selectedSize;
    const options = [
      `Print size: ${sizeLabel} ($${selectedSize})`,
      framed ? 'Framed (+$30)' : null,
      canvas ? 'Canvas (+$60)' : null,
    ]
      .filter(Boolean)
      .join(', ');

    const cartData = {
      items: [
        {
          id: `print-${artwork?.id}-${selectedSize}`,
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
          size: sizeLabel,
          details: { material: 'Print', size: sizeLabel, framed, canvas },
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

  if (!artwork) return null;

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
          {/* Image column — fixed frame; dots stay here */}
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

          {/* Details — stretches with image column height */}
          <div className="flex flex-col justify-between gap-6 lg:pl-2">
            <div className="space-y-5">
              <h1 className="text-2xl sm:text-3xl font-bold text-primary">{artwork.title}</h1>

              <div className="space-y-2 text-sm sm:text-base text-gray-700 border-l-4 border-accent pl-4">
                <p>
                  Please understand that you&apos;re buying a <strong>copy</strong> of the artwork,
                  not the original painting.
                </p>
                <p className="text-gray-500">Shipping calculated at checkout.</p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                  Print size (USD base)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PRINT_SIZES.map((size) => (
                    <button
                      key={size.id}
                      type="button"
                      onClick={() => setSelectedSize(size.id)}
                      className={`rounded-xl border-2 px-2 py-3 text-center transition-all ${
                        selectedSize === size.id
                          ? 'border-primary bg-primary/10 text-primary font-bold'
                          : 'border-gray-200 hover:border-primary/40'
                      }`}
                    >
                      <span className="block text-lg font-bold">${size.id}</span>
                      <span className="block text-xs text-gray-500">{size.label}</span>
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
                    Framed <span className="text-gray-500">(+ ${FRAMED_ADD_USD})</span>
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
                    Canvas <span className="text-gray-500">(+ ${CANVAS_ADD_USD} per size)</span>
                  </span>
                </label>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-4 pt-2">
              <div className="guze-print-price text-center sm:text-left">
                <span className="block text-xs text-gray-500 mb-0.5">Total (approx.)</span>
                <span className="text-2xl sm:text-3xl font-bold text-primary">
                  {formatFrw(totalRwf)}
                </span>
                <span className="block text-xs text-gray-400 mt-0.5">
                  (${totalUsd} USD equivalent)
                </span>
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
