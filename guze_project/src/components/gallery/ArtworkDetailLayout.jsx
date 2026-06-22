import PropTypes from 'prop-types';
import ArtworkImageViewer from '~components/gallery/ArtworkImageViewer';

/**
 * Shared two-column artwork layout (image + details) used on Buy and Art Gallery.
 */
const ArtworkDetailLayout = ({
  title,
  description,
  mediums,
  artist,
  images,
  placeholder,
  imageFit = 'cover',
  onSlideClick,
  currentImageIndex = 0,
  onIndexChange,
  footer,
}) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch">
    <div className="flex flex-col min-h-[280px] sm:min-h-[420px] lg:min-h-[520px]">
      <ArtworkImageViewer
        images={images}
        title={title}
        placeholder={placeholder}
        imageFit={imageFit}
        className="h-full min-h-[280px] sm:min-h-[420px] lg:min-h-[520px]"
        currentIndex={currentImageIndex}
        onIndexChange={onIndexChange}
        onSlideClick={onSlideClick}
      />
    </div>

    <div className="flex flex-col justify-between gap-6 lg:pl-2">
      <div>
        <h1 className="text-2xl sm:text-3xl lg:text-5xl xl:text-6xl font-bold text-black mb-4 sm:mb-6 lg:mb-10">
          {title}
        </h1>

        <div className="space-y-4 sm:space-y-6 lg:space-y-8">
          <div>
            <h2 className="text-lg sm:text-xl lg:text-2xl xl:text-3xl font-bold text-black mb-2 lg:mb-4">
              Description:
            </h2>
            <p className="text-sm sm:text-base lg:text-lg xl:text-xl text-gray-700 leading-relaxed">
              {description || 'No description available'}
            </p>
          </div>

          <div>
            <h2 className="text-lg sm:text-xl lg:text-2xl xl:text-3xl font-bold text-black mb-2 lg:mb-4">
              Mediums:
            </h2>
            <p className="text-sm sm:text-base lg:text-lg xl:text-xl text-gray-700 leading-relaxed">
              {mediums || 'Not specified'}
            </p>
          </div>

          <div>
            <h2 className="text-lg sm:text-xl lg:text-2xl xl:text-3xl font-bold text-black mb-2 lg:mb-4">
              Artist:
            </h2>
            <p className="text-sm sm:text-base lg:text-lg xl:text-xl text-gray-700 leading-relaxed">
              {artist || 'Unknown Artist'}
            </p>
          </div>
        </div>
      </div>

      {footer ? <div className="mt-auto pt-4">{footer}</div> : null}
    </div>
  </div>
);

ArtworkDetailLayout.propTypes = {
  title: PropTypes.string.isRequired,
  description: PropTypes.string,
  mediums: PropTypes.string,
  artist: PropTypes.string,
  images: PropTypes.arrayOf(PropTypes.string),
  placeholder: PropTypes.string,
  imageFit: PropTypes.oneOf(['contain', 'cover']),
  onSlideClick: PropTypes.func,
  currentImageIndex: PropTypes.number,
  onIndexChange: PropTypes.func,
  footer: PropTypes.node,
};

export default ArtworkDetailLayout;
