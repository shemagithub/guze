import { PRODUCT_IMAGE_BASE } from '../config/api';
import React from 'react';
import { HiOutlineX } from 'react-icons/hi';
import { formatMoney } from '../utils/currency';

interface ProductItem {
  id: number;
  product_name: string;
  product_description: string;
  product_image: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  material: string;
  size: string;
  washable: boolean;
  // Currency conversion fields
  converted_currency?: string | null;
  converted_price?: number | null;
  converted_unit_price?: number | null;
  converted_total?: number | null;
  converted_total_price?: number | null;
}

interface ProductItemDetailsModalProps {
  item: ProductItem | null;
  currency: string;
  isOpen: boolean;
  onClose: () => void;
}

const ProductItemDetailsModal: React.FC<ProductItemDetailsModalProps> = ({ 
  item, 
  currency, 
  isOpen, 
  onClose 
}) => {
  if (!isOpen || !item) return null;

  const IMAGE_BASE = PRODUCT_IMAGE_BASE;
  const imageUrl = item.product_image 
    ? `${IMAGE_BASE}${item.product_image}` 
    : 'https://via.placeholder.com/400x400?text=No+Image';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
      <div className="bg-white dark:bg-primary-dark rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-primary/20 dark:border-secondary/20">
          <h2 className="text-2xl font-bold text-primary dark:text-secondary">
            Product Details
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-secondary dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <HiOutlineX className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-150px)]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Product Image */}
            <div className="space-y-4">
              <div className="bg-secondary dark:bg-gray-700 rounded-lg overflow-hidden">
                <img
                  src={imageUrl}
                  alt={item.product_name}
                  className="w-full h-auto object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = 'https://via.placeholder.com/400x400?text=No+Image';
                  }}
                />
              </div>
            </div>

            {/* Product Information */}
            <div className="space-y-6">
              {/* Basic Info */}
              <div>
                <h3 className="text-xl font-bold text-primary dark:text-secondary mb-2">
                  {item.product_name}
                </h3>
                {item.product_description && (
                  <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed">
                    {item.product_description}
                  </p>
                )}
              </div>

              {/* Product Details */}
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-3">
                <h4 className="font-semibold text-primary dark:text-secondary mb-3">
                  Product Specifications
                </h4>
                
                {item.material && (
                  <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-600">
                    <span className="text-gray-600 dark:text-gray-300 font-medium">Material:</span>
                    <span className="text-primary dark:text-secondary font-semibold">{item.material}</span>
                  </div>
                )}
                
                {item.size && (
                  <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-600">
                    <span className="text-gray-600 dark:text-gray-300 font-medium">Size:</span>
                    <span className="text-primary dark:text-secondary font-semibold">{item.size}</span>
                  </div>
                )}
                
                <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-600">
                  <span className="text-gray-600 dark:text-gray-300 font-medium">Washable:</span>
                  <span className={`font-semibold ${item.washable ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                    {item.washable ? 'Yes' : 'No'}
                  </span>
                </div>
              </div>

              {/* Order Details */}
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 space-y-3">
                <h4 className="font-semibold text-primary dark:text-secondary mb-3">
                  Order Information
                </h4>
                
                <div className="flex justify-between items-center py-2 border-b border-blue-200 dark:border-blue-700">
                  <span className="text-gray-600 dark:text-gray-300 font-medium">Quantity:</span>
                  <span className="text-primary dark:text-secondary font-semibold text-lg">
                    {item.quantity}
                  </span>
                </div>
                
                <div className="flex justify-between items-center py-2 border-b border-blue-200 dark:border-blue-700">
                  <span className="text-gray-600 dark:text-gray-300 font-medium">Unit Price:</span>
                  {item.converted_currency && item.converted_unit_price ? (
                    <div className="flex flex-col items-end">
                      <span className="text-primary dark:text-secondary font-semibold">
                        {formatMoney(item.converted_unit_price, item.converted_currency)}
                      </span>
                      <span className="text-xs text-gray-500 line-through">
                        {formatMoney(item.unit_price, currency)}
                      </span>
                    </div>
                  ) : (
                    <span className="text-primary dark:text-secondary font-semibold">
                      {formatMoney(item.unit_price, currency)}
                    </span>
                  )}
                </div>
                
                <div className="flex justify-between items-center py-2">
                  <span className="text-primary dark:text-secondary font-bold text-lg">Total Price:</span>
                  {item.converted_currency && item.converted_total_price ? (
                    <div className="flex flex-col items-end">
                      <span className="text-blue-600 dark:text-blue-400 font-bold text-xl">
                        {formatMoney(item.converted_total_price, item.converted_currency)}
                      </span>
                      <span className="text-xs text-gray-500 line-through">
                        {formatMoney(item.total_price, currency)}
                      </span>
                    </div>
                  ) : (
                    <span className="text-blue-600 dark:text-blue-400 font-bold text-xl">
                      {formatMoney(item.total_price, currency)}
                    </span>
                  )}
                </div>
              </div>

              {/* Calculation Info */}
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                <p className="text-xs text-primary/70 dark:text-secondary/80 text-center">
                  {item.converted_currency && item.converted_unit_price && item.converted_total_price ? (
                    <>
                      {item.quantity} × {formatMoney(item.converted_unit_price, item.converted_currency)} = {formatMoney(item.converted_total_price, item.converted_currency)}
                      <br />
                      <span className="line-through">
                        {item.quantity} × {formatMoney(item.unit_price, currency)} = {formatMoney(item.total_price, currency)}
                      </span>
                    </>
                  ) : (
                    <>
                      {item.quantity} × {formatMoney(item.unit_price, currency)} = {formatMoney(item.total_price, currency)}
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end p-6 border-t border-primary/20 dark:border-secondary/20">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductItemDetailsModal;

