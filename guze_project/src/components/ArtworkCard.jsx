import PropTypes from 'prop-types';
import { formatFrw } from '~components/CurrencySelector';

const ArtworkCard = ({ artwork, onClick }) => {
  return (
    <div
      className="relative group cursor-pointer overflow-hidden rounded-lg shadow-lg"
      onClick={() => onClick(artwork)}
    >
      <img
        src={artwork.image}
        alt={artwork.title}
        className="w-full h-64 object-cover transition-transform duration-300 group-hover:scale-110"
      />
      <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white p-4">
        <h3 className="text-lg font-semibold">{artwork.title}</h3>
        <p className="text-sm">{formatFrw(artwork.price)}</p>
      </div>
    </div>
  );
};

ArtworkCard.propTypes = {
  artwork: PropTypes.shape({
    id: PropTypes.number.isRequired,
    title: PropTypes.string.isRequired,
    price: PropTypes.number.isRequired,
    image: PropTypes.string.isRequired,
  }).isRequired,
  onClick: PropTypes.func.isRequired,
};

export default ArtworkCard; 