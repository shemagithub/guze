import PropTypes from 'prop-types';
import { useCallback, useEffect } from 'react';
import { formatFrw } from '~components/CurrencySelector';

const FullscreenModal = ({ artwork, isOpen, onClose, onPurchase }) => {
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-guze-modal flex items-center justify-center bg-black bg-opacity-75">
      <div className="relative w-full max-w-4xl p-4">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-white hover:text-gray-300"
          aria-label="Close modal"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <img
          src={artwork.image}
          alt={artwork.title}
          className="w-full h-auto max-h-[80vh] object-contain"
        />

        <div className="mt-4 text-white">
          <h2 className="text-2xl font-bold">{artwork.title}</h2>
          <p className="mt-2">{artwork.description}</p>
          <p className="mt-2 text-xl">{formatFrw(artwork.price)}</p>
          <button
            onClick={() => onPurchase(artwork)}
            className="mt-4 px-6 py-2 bg-[#ffb400] text-white font-bold rounded-full
              hover:bg-[#ffc133] transition-all duration-200"
          >
            Purchase
          </button>
        </div>
      </div>
    </div>
  );
};

FullscreenModal.propTypes = {
  artwork: PropTypes.shape({
    id: PropTypes.number.isRequired,
    title: PropTypes.string.isRequired,
    description: PropTypes.string.isRequired,
    price: PropTypes.number.isRequired,
    image: PropTypes.string.isRequired,
  }).isRequired,
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onPurchase: PropTypes.func.isRequired,
};

export default FullscreenModal; 