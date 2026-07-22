import { useState, useCallback, useRef } from 'react';
import PropTypes from 'prop-types';
import { FaChevronLeft, FaChevronRight, FaExpand } from 'react-icons/fa';
import ArtworkFullscreenModal from '~components/gallery/ArtworkFullscreenModal';
import { useSwipeCarousel } from '~hooks/useSwipeCarousel';
import { useImageFrameControls, mergeFrameHandlers } from '~hooks/useImageFrameControls';

const NAV_BTN =
  'guze-frame-nav-btn z-30 flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-full bg-[#2c2c6c] text-white shadow-lg transition-transform hover:bg-[#1f2154] active:scale-95 touch-manipulation';

/**
 * Single cream card — prev/next, tap image for fullscreen (same modal as Buy page).
 */
const ProductImageGrid = ({
  images = [],
  title = 'Product',
  currentIndex = 0,
  onIndexChange,
  variant = 'default',
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const touchMovedRef = useRef(false);
  const list = images?.length ? images : [];
  const index = list.length
    ? Math.min(Math.max(0, currentIndex), list.length - 1)
    : 0;
  const hasMultiple = list.length > 1;

  const setIndex = useCallback(
    (next) => {
      if (!list.length) return;
      const safe = ((next % list.length) + list.length) % list.length;
      onIndexChange?.(safe);
    },
    [list.length, onIndexChange]
  );

  const goPrev = useCallback(
    (e) => {
      e?.preventDefault?.();
      e?.stopPropagation?.();
      if (!hasMultiple) return;
      setIndex(index - 1);
    },
    [hasMultiple, index, setIndex]
  );

  const goNext = useCallback(
    (e) => {
      e?.preventDefault?.();
      e?.stopPropagation?.();
      if (!hasMultiple) return;
      setIndex(index + 1);
    },
    [hasMultiple, index, setIndex]
  );

  const swipeHandlers = useSwipeCarousel({
    enabled: hasMultiple,
    onNext: () => {
      touchMovedRef.current = true;
      setIndex(index + 1);
    },
    onPrev: () => {
      touchMovedRef.current = true;
      setIndex(index - 1);
    },
  });

  const { interactionClassName, interactionHandlers } = useImageFrameControls();

  const openFullscreen = useCallback(() => {
    if (!list.length) return;
    setIsFullscreen(true);
  }, [list.length]);

  const handleImageActivate = (e) => {
    e?.stopPropagation?.();
    if (touchMovedRef.current) {
      touchMovedRef.current = false;
      return;
    }
    openFullscreen();
  };

  const handleImageClick = (e) => {
    if (e.nativeEvent?.pointerType === 'touch') return;
    handleImageActivate(e);
  };

  const handleTouchStart = (e) => {
    touchMovedRef.current = false;
    interactionHandlers.onTouchStart?.(e);
    swipeHandlers.onTouchStart?.(e);
  };

  const handleTouchEnd = (e) => {
    swipeHandlers.onTouchEnd?.(e);
    if (!touchMovedRef.current) {
      openFullscreen();
    }
    touchMovedRef.current = false;
    interactionHandlers.onTouchEnd?.(e);
  };

  if (!list.length) {
    return (
      <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-[#2c2c6c]/12 bg-[#FEF7DD] p-6">
        <p className="text-sm text-gray-500">No images</p>
      </div>
    );
  }

  const currentSrc = list[index];
  const isPayment = variant === 'payment';

  const imageBlock = (
    <>
      <div
        className={`relative flex w-full items-center justify-center ${
          isPayment
            ? 'min-h-[200px] sm:min-h-[240px] px-2'
            : `min-h-[260px] sm:min-h-[300px] md:min-h-[320px] px-2 py-4 sm:px-3 sm:py-6`
        }`}
      >
        {hasMultiple && (
          <button
            type="button"
            onClick={goPrev}
            className={`${NAV_BTN} absolute left-0 sm:left-1 top-1/2 -translate-y-1/2`}
            aria-label="Previous image"
          >
            <FaChevronLeft className="text-lg sm:text-xl" aria-hidden />
          </button>
        )}

        <div
          className={`guze-swipe-area relative flex flex-1 items-center justify-center ${
            hasMultiple ? 'mx-10 sm:mx-12' : 'mx-2'
          } ${isPayment ? 'min-h-[180px] sm:min-h-[220px]' : 'min-h-[200px] sm:min-h-[240px]'}`}
          onClick={handleImageClick}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onPointerDown={(e) => {
            interactionHandlers.onPointerDown?.(e);
            swipeHandlers.onPointerDown?.(e);
          }}
          onPointerMove={swipeHandlers.onPointerMove}
          onPointerUp={swipeHandlers.onPointerUp}
          onPointerCancel={swipeHandlers.onPointerCancel}
        >
          <div
            className="pointer-events-none absolute right-1 top-1 z-20 flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-medium text-white sm:right-2 sm:px-2.5 sm:py-1 sm:text-xs"
            aria-hidden
          >
            <FaExpand className="text-[10px] sm:text-xs" />
            <span className="hidden sm:inline">Tap or click to enlarge</span>
            <span className="sm:hidden">Tap to enlarge</span>
          </div>

          <button
            type="button"
            onClick={handleImageClick}
            className={`flex w-full cursor-zoom-in touch-manipulation items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb400] ${
              isPayment
                ? 'max-h-[200px] sm:max-h-[240px]'
                : 'max-h-[220px] sm:max-h-[260px] md:max-h-[280px] rounded-xl'
            }`}
            aria-label="View image fullscreen"
          >
            <img
              key={currentSrc}
              src={currentSrc}
              alt={`${title} — image ${index + 1}`}
              className={`w-full object-contain pointer-events-none ${
                isPayment
                  ? 'max-h-[200px] sm:max-h-[240px]'
                  : 'max-h-[220px] sm:max-h-[260px] md:max-h-[280px]'
              }`}
              draggable={false}
              decoding="sync"
              onError={(e) => {
                e.target.src = '/placeholder-image.jpg';
              }}
            />
          </button>
        </div>

        {hasMultiple && (
          <button
            type="button"
            onClick={goNext}
            className={`${NAV_BTN} absolute right-0 sm:right-1 top-1/2 -translate-y-1/2`}
            aria-label="Next image"
          >
            <FaChevronRight className="text-lg sm:text-xl" aria-hidden />
          </button>
        )}
      </div>

      {hasMultiple && isPayment && (
        <div className="mt-3 flex justify-center gap-2">
          {list.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIndex(i);
              }}
              className={`h-2.5 w-2.5 rounded-full transition-colors duration-200 ${
                i === index ? 'bg-[#FFA500]' : 'bg-gray-300'
              }`}
              aria-label={`Go to image ${i + 1}`}
              aria-current={i === index ? 'true' : undefined}
            />
          ))}
        </div>
      )}
    </>
  );

  return (
    <>
      <div
        className={
          isPayment
            ? `relative w-full ${interactionClassName}`
            : `relative w-full overflow-hidden rounded-2xl border border-[#2c2c6c]/12 bg-[#FEF7DD] shadow-sm ${interactionClassName}`
        }
      >
        {imageBlock}
      </div>

      <ArtworkFullscreenModal
        isOpen={isFullscreen}
        onClose={() => setIsFullscreen(false)}
        images={list}
        title={title}
        currentIndex={index}
        onIndexChange={setIndex}
      />
    </>
  );
};

ProductImageGrid.propTypes = {
  images: PropTypes.arrayOf(PropTypes.string),
  title: PropTypes.string,
  currentIndex: PropTypes.number,
  onIndexChange: PropTypes.func,
  variant: PropTypes.oneOf(['default', 'payment']),
};

export default ProductImageGrid;
