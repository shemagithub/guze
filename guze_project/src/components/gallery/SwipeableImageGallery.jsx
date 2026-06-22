import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import ArtworkImageViewer from '~components/gallery/ArtworkImageViewer';
import ArtworkFullscreenModal from '~components/gallery/ArtworkFullscreenModal';

/**
 * Inline swipeable gallery + fullscreen viewer (use anywhere with multiple images).
 */
const SwipeableImageGallery = ({
  images = [],
  title = 'Gallery',
  placeholder,
  imageFit = 'contain',
  className = '',
  showFullscreen = true,
  currentIndex: controlledIndex,
  onIndexChange,
}) => {
  const [internalIndex, setInternalIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const isControlled = typeof controlledIndex === 'number';
  const index = isControlled ? controlledIndex : internalIndex;

  const setIndex = (next) => {
    if (!isControlled) setInternalIndex(next);
    onIndexChange?.(next);
  };

  useEffect(() => {
    if (images.length > 0 && index >= images.length) setIndex(0);
  }, [images.length, index]);

  const openFullscreen = (slideIndex) => {
    if (!showFullscreen || !images.length) return;
    const safe = Math.min(Math.max(0, slideIndex), images.length - 1);
    setIndex(safe);
    setIsFullscreen(true);
  };

  const list = images?.length ? images : placeholder ? [placeholder] : [];

  return (
    <>
      <ArtworkImageViewer
        images={list}
        title={title}
        placeholder={placeholder}
        imageFit={imageFit}
        className={className}
        currentIndex={index}
        onIndexChange={setIndex}
        onSlideClick={showFullscreen ? openFullscreen : undefined}
      />
      {showFullscreen && (
        <ArtworkFullscreenModal
          isOpen={isFullscreen}
          onClose={() => setIsFullscreen(false)}
          images={list}
          title={title}
          currentIndex={index}
          onIndexChange={setIndex}
        />
      )}
    </>
  );
};

SwipeableImageGallery.propTypes = {
  images: PropTypes.arrayOf(PropTypes.string),
  title: PropTypes.string,
  placeholder: PropTypes.string,
  imageFit: PropTypes.oneOf(['contain', 'cover']),
  className: PropTypes.string,
  showFullscreen: PropTypes.bool,
  currentIndex: PropTypes.number,
  onIndexChange: PropTypes.func,
};

export default SwipeableImageGallery;
