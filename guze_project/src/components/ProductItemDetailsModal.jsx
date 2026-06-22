import React from 'react';
import { FaTimes } from 'react-icons/fa';
import { formatMoney } from '~components/CurrencySelector';
import { API_BASE_URL, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';

const ProductItemDetailsModal = ({ item, currency, isOpen, onClose }) => {
  if (!isOpen || !item) return null;

    // Get product image - prioritize product_image, fallback to image
  let imageFilename = item.product_image || item.image || '';
  // Remove any full URLs and extract just the filename
  if (imageFilename && imageFilename.includes('/')) {
    imageFilename = imageFilename.split('/').pop();
  }
  // Create inline SVG placeholder instead of external URL
  const placeholderImage = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Crect fill='%23f3f4f6' width='400' height='400'/%3E%3Ctext fill='%239ca3af' font-family='sans-serif' font-size='18' x='50%25' y='50%25' text-anchor='middle' dominant-baseline='middle'%3ENo Image Available%3C/text%3E%3C/svg%3E";
  const imageUrl = imageFilename 
    ? `${IMAGE_BASE}${imageFilename}` 
    : placeholderImage;

  const unitPrice = parseFloat(item.unit_price || item.price || 0);
  const quantity = parseInt(item.quantity || 0);
  const totalPrice = parseFloat(item.total_price || (unitPrice * quantity));

  return (
    <div className="fixed inset-0 z-guze-modal bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">
            Product Details
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <FaTimes className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-150px)]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Product Image */}
            <div className="space-y-4">
              <div className="bg-gray-100 rounded-lg overflow-hidden min-h-[300px] flex items-center justify-center">
                <img
                  src={imageUrl}
                  alt={item.product_name || 'Product'}
                  className="w-full h-auto object-cover max-h-[500px]"
                  loading="lazy"
                  onError={(e) => {
                    const target = e.target;
                    // Use inline SVG placeholder on error
                    const placeholderSvg = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Crect fill='%23f3f4f6' width='400' height='400'/%3E%3Ctext fill='%239ca3af' font-family='sans-serif' font-size='18' x='50%25' y='50%25' text-anchor='middle' dominant-baseline='middle'%3ENo Image Available%3C/text%3E%3C/svg%3E";
                    target.src = placeholderSvg;
                    target.className = 'w-full h-auto object-contain';
                  }}
                />
              </div>
            </div>

            {/* Product Information */}
            <div className="space-y-6">
              {/* Basic Info */}
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  {item.product_name || 'Product'}
                </h3>
                {(item.product_description || item.description) && (
                  <p className="text-gray-600 text-sm leading-relaxed">
                    {item.product_description || item.description}
                  </p>
                )}
              </div>

              {/* Product Details */}
              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                <h4 className="font-semibold text-gray-900 mb-3">
                  Product Specifications
                </h4>
                
                {item.material && (
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-gray-600 font-medium">Material:</span>
                    <span className="text-gray-900 font-semibold">{item.material}</span>
                  </div>
                )}
                
                {item.size && (
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-gray-600 font-medium">Size:</span>
                    <span className="text-gray-900 font-semibold">{item.size}</span>
                  </div>
                )}
                
                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span className="text-gray-600 font-medium">Washable:</span>
                  <span className={`font-semibold ${item.washable ? 'text-green-600' : 'text-red-600'}`}>
                    {item.washable ? 'Yes' : 'No'}
                  </span>
                </div>
              </div>

              {/* Order Details */}
              <div className="bg-[#FEF7DD] rounded-lg p-4 space-y-3">
                <h4 className="font-semibold text-gray-900 mb-3">
                  Order Information
                </h4>
                
                <div className="flex justify-between items-center py-2 border-b border-[#FFA500]/20">
                  <span className="text-gray-600 font-medium">Quantity:</span>
                  <span className="text-gray-900 font-semibold text-lg">
                    {quantity}
                  </span>
                </div>
                
                <div className="flex justify-between items-center py-2 border-b border-[#FFA500]/20">
                  <span className="text-gray-600 font-medium">Unit Price:</span>
                  <span className="text-gray-900 font-semibold">
                    {formatMoney(unitPrice, currency || 'RWF')}
                  </span>
                </div>
                
                <div className="flex justify-between items-center py-2">
                  <span className="text-gray-900 font-bold text-lg">Total Price:</span>
                  <span className="text-[#FFA500] font-bold text-xl">
                    {formatMoney(totalPrice, currency || 'RWF')}
                  </span>
                </div>
              </div>

              {/* Calculation Info */}
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 text-center">
                  {quantity} × {formatMoney(unitPrice, currency || 'RWF')} = {formatMoney(totalPrice, currency || 'RWF')}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-[#FFA500] text-white rounded-lg hover:bg-[#ffc133] transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductItemDetailsModal;

