import { useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';
import { FaChevronLeft, FaChevronRight, FaTimes } from 'react-icons/fa';
import { useSwipeCarousel } from '~hooks/useSwipeCarousel';
import { useImageFrameControls, mergeFrameHandlers } from '~hooks/useImageFrameControls';

/**
 * Fullscreen image viewer — swipe, drag, keyboard, responsive controls.
 */
const ArtworkFullscreenModal = ({
  isOpen,
  onClose,
  images = [],
  title = 'Artwork',
  currentIndex = 0,
  onIndexChange,
}) => {
  const list = images?.length ? images : [];
  const index = list.length ? Math.min(Math.max(0, currentIndex), list.length - 1) : 0;

  const goTo = useCallback(
    (next) => {
      if (list.length <= 1) return;
      const safe = ((next % list.length) + list.length) % list.length;
      onIndexChange?.(safe);
    },
    [list.length, onIndexChange]
  );

  const goPrev = useCallback(() => goTo(index === 0 ? list.length - 1 : index - 1), [goTo, index, list.length]);
  const goNext = useCallback(() => goTo(index === list.length - 1 ? 0 : index + 1), [goTo, index, list.length]);

  const swipeHandlers = useSwipeCarousel({
    enabled: isOpen && list.length > 1,
    onNext: goNext,
    onPrev: goPrev,
  });

  const { interactionClassName, interactionHandlers } = useImageFrameControls();
  const frameHandlers = mergeFrameHandlers(interactionHandlers, swipeHandlers);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose, goPrev, goNext]);

  if (!isOpen || !list.length) return null;

  const currentSrc = list[index];

  return createPortal(
    <div
      className="fixed inset-0 z-guze-modal flex flex-col bg-[#0d0d12]/95 touch-manipulation"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} — fullscreen view`}
      onClick={onClose}
    >
      <div
        className="flex shrink-0 items-center justify-between gap-3 px-3 py-3 sm:px-5 sm:py-4"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="min-w-0 flex-1 truncate text-sm font-medium text-white/90 sm:text-base">
          {title}
        </p>
        {list.length > 1 && (
          <span className="shrink-0 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white sm:text-sm">
            {index + 1} / {list.length}
          </span>
        )}
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFA500] text-white shadow-lg active:scale-95 sm:h-11 sm:w-11"
          aria-label="Close fullscreen"
        >
          <FaTimes className="text-lg sm:text-xl" />
        </button>
      </div>

      <div
        className={`guze-swipe-area relative flex min-h-0 flex-1 items-center justify-center px-2 pb-2 sm:px-4 ${interactionClassName}`}
        onClick={(e) => e.stopPropagation()}
        {...frameHandlers}
      >
        <img
          key={currentSrc}
          src={currentSrc}
          alt={`${title} — image ${index + 1} of ${list.length}`}
          className="guze-fs-image max-h-[min(78dvh,900px)] max-w-full select-none object-contain pointer-events-none"
          decoding="async"
          draggable={false}
        />

        {list.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goPrev();
              }}
              className="guze-carousel-nav absolute left-1 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#FFA500] text-white shadow-lg active:scale-95 sm:left-4 sm:h-14 sm:w-14"
              aria-label="Previous image"
            >
              <FaChevronLeft className="text-lg sm:text-2xl" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goNext();
              }}
              className="guze-carousel-nav absolute right-1 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#FFA500] text-white shadow-lg active:scale-95 sm:right-4 sm:h-14 sm:w-14"
              aria-label="Next image"
            >
              <FaChevronRight className="text-lg sm:text-2xl" />
            </button>
            <p className="pointer-events-none absolute bottom-2 left-0 right-0 text-center text-xs text-white/70">
              Swipe, drag, or use arrows
            </p>
          </>
        )}
      </div>

      {list.length > 1 && (
        <div
          className="shrink-0 space-y-3 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-center gap-2">
            {list.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onIndexChange?.(i)}
                className={`h-2.5 rounded-full transition-all duration-150 touch-manipulation ${
                  i === index ? 'w-6 bg-[#FFA500]' : 'w-2.5 bg-white/40 hover:bg-white/60'
                }`}
                aria-label={`Go to image ${i + 1}`}
                aria-current={i === index ? 'true' : undefined}
              />
            ))}
          </div>
          <div className="flex justify-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {list.map((src, i) => (
              <button
                key={`${src}-${i}`}
                type="button"
                onClick={() => onIndexChange?.(i)}
                className={`h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 transition-all duration-150 touch-manipulation sm:h-14 sm:w-14 ${
                  i === index ? 'border-[#FFA500] ring-2 ring-[#FFA500]/40' : 'border-white/20 opacity-70 hover:opacity-100'
                }`}
                aria-label={`Thumbnail ${i + 1}`}
              >
                <img src={src} alt="" className="h-full w-full object-cover pointer-events-none" loading="lazy" draggable={false} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};

ArtworkFullscreenModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  images: PropTypes.arrayOf(PropTypes.string),
  title: PropTypes.string,
  currentIndex: PropTypes.number,
  onIndexChange: PropTypes.func,
};

export default ArtworkFullscreenModal;
