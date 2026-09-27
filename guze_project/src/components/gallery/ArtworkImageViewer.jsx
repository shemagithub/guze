import { useState, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import { FaChevronLeft, FaChevronRight, FaCircle, FaExpand } from 'react-icons/fa';
import { useSwipeCarousel } from '~hooks/useSwipeCarousel';
import { useImageFrameControls, mergeFrameHandlers } from '~hooks/useImageFrameControls';

/**
 * Inline image carousel — swipe (touch), drag (mouse), arrows, dots. Tap to open fullscreen.
 */
const ArtworkImageViewer = ({
  images,
  title = 'Artwork',
  placeholder,
  className = '',
  imageFit = 'contain',
  currentIndex,
  onIndexChange,
  onSlideClick,
}) => {
  const objectClass = imageFit === 'cover' ? 'object-cover' : 'object-contain';
  const list = images?.length ? images : placeholder ? [placeholder] : [];
  const [internalIndex, setInternalIndex] = useState(0);
  const isControlled = typeof currentIndex === 'number';
  const index = isControlled ? currentIndex : internalIndex;

  const setIndex = useCallback(
    (next) => {
      if (list.length === 0) return;
      const safe = ((next % list.length) + list.length) % list.length;
      if (!isControlled) setInternalIndex(safe);
      onIndexChange?.(safe);
    },
    [isControlled, list.length, onIndexChange]
  );

  useEffect(() => {
    if (list.length === 0) return;
    if (index >= list.length) setIndex(0);
  }, [list.length, index, setIndex]);

  const goTo = (next, e) => {
    e?.stopPropagation?.();
    e?.preventDefault?.();
    if (list.length <= 1) return;
    setIndex(next);
  };

  const goPrev = useCallback(() => {
    if (list.length <= 1) return;
    setIndex(index === 0 ? list.length - 1 : index - 1);
  }, [index, list.length, setIndex]);

  const goNext = useCallback(() => {
    if (list.length <= 1) return;
    setIndex(index === list.length - 1 ? 0 : index + 1);
  }, [index, list.length, setIndex]);

  const swipeHandlers = useSwipeCarousel({
    enabled: list.length > 1,
    onNext: goNext,
    onPrev: goPrev,
  });

  const { interactionClassName, interactionHandlers } = useImageFrameControls();
  const frameHandlers = mergeFrameHandlers(interactionHandlers, swipeHandlers);

  const handleSlideClick = (i, e) => {
    e.stopPropagation();
    if (onSlideClick) {
      onSlideClick(i);
      return;
    }
    if (i !== index) setIndex(i);
  };

  if (!list.length) {
    return (
      <div className={`guze-art-frame flex items-center justify-center bg-gray-100 ${className}`}>
        <p className="text-gray-400 text-sm">No image</p>
      </div>
    );
  }

  const handleFrameClick = (e) => {
    if (!onSlideClick) return;
    if (e.target.closest('.guze-carousel-nav')) return;
    handleSlideClick(index, e);
  };

  return (
    <div
      className={`guze-art-frame guze-swipe-area relative ${interactionClassName} ${className}`}
      onClick={onSlideClick ? handleFrameClick : undefined}
      {...frameHandlers}
    >
      <div className="guze-art-frame-inner overflow-hidden select-none">
        {list.map((src, i) => {
          const shouldLoad = i === index || i === 0;
          return (
          <button
            key={`${src}-${i}`}
            type="button"
            onClick={(e) => handleSlideClick(i, e)}
            className={`guze-art-slide absolute inset-0 h-full w-full border-0 bg-transparent p-0 transition-opacity duration-150 ease-out ${
              i === index
                ? 'z-10 cursor-zoom-in opacity-100'
                : 'z-0 pointer-events-none opacity-0'
            }`}
            aria-label={onSlideClick ? `View image ${i + 1} fullscreen` : `Show image ${i + 1}`}
            tabIndex={i === index ? 0 : -1}
          >
            <img
              src={shouldLoad ? src : undefined}
              data-src={src}
              alt={`${title} ${i + 1}`}
              className={`h-full w-full ${objectClass} p-2 pointer-events-none`}
              draggable={false}
              loading={i === index ? 'eager' : 'lazy'}
              decoding={i === index ? 'sync' : 'async'}
              fetchPriority={i === index ? 'high' : 'low'}
            />
          </button>
          );
        })}
      </div>

      {onSlideClick && (
        <div
          className="pointer-events-none absolute right-3 top-3 z-20 flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-[10px] font-medium text-white sm:text-xs"
          aria-hidden
        >
          <FaExpand className="text-[10px] sm:text-xs" />
          <span className="hidden sm:inline">Tap or click to enlarge</span>
        </div>
      )}

      {list.length > 1 && (
        <>
          <span className="pointer-events-none absolute left-3 top-3 z-20 rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-semibold text-white sm:text-xs">
            {index + 1} / {list.length}
          </span>
          <p className="pointer-events-none absolute bottom-12 left-0 right-0 z-20 text-center text-[10px] text-white/80 sm:bottom-14 sm:text-xs">
            <span className="rounded-full bg-black/40 px-2 py-0.5">Swipe or drag</span>
          </p>
          <button
            type="button"
            onClick={(e) => goTo(index === 0 ? list.length - 1 : index - 1, e)}
            className="guze-carousel-nav absolute left-1 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-primary/90 text-white shadow-md active:scale-95 sm:left-2 sm:h-11 sm:w-11"
            aria-label="Previous image"
          >
            <FaChevronLeft className="text-sm sm:text-base" />
          </button>
          <button
            type="button"
            onClick={(e) => goTo(index === list.length - 1 ? 0 : index + 1, e)}
            className="guze-carousel-nav absolute right-1 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-primary/90 text-white shadow-md active:scale-95 sm:right-2 sm:h-11 sm:w-11"
            aria-label="Next image"
          >
            <FaChevronRight className="text-sm sm:text-base" />
          </button>
          <div className="absolute bottom-2 left-0 right-0 z-20 flex justify-center gap-1.5 sm:bottom-3">
            {list.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => goTo(i, e)}
                className="p-1.5 focus:outline-none touch-manipulation"
                aria-label={`Image ${i + 1}`}
              >
                <FaCircle
                  className={`text-[8px] transition-colors duration-150 ${
                    i === index ? 'text-accent' : 'text-white/70'
                  }`}
                />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

ArtworkImageViewer.propTypes = {
  images: PropTypes.arrayOf(PropTypes.string),
  title: PropTypes.string,
  placeholder: PropTypes.string,
  className: PropTypes.string,
  imageFit: PropTypes.oneOf(['contain', 'cover']),
  currentIndex: PropTypes.number,
  onIndexChange: PropTypes.func,
  onSlideClick: PropTypes.func,
};

export default ArtworkImageViewer;
