import React from 'react';
import { HiOutlineX, HiOutlineStar, HiOutlineCurrencyDollar, HiOutlineClock, HiOutlineTag } from 'react-icons/hi';
import { Service } from '../api/services';
import { formatFrw } from '../utils/currency';

interface ServiceDetailsProps {
  isOpen: boolean;
  onClose: () => void;
  service: Service | null;
}

const ServiceDetails: React.FC<ServiceDetailsProps> = ({
  isOpen,
  onClose,
  service
}) => {
  if (!isOpen || !service) return null;

  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 0; i < fullStars; i++) {
      stars.push(
        <HiOutlineStar key={i} className="h-5 w-5 text-yellow-400 fill-current" />
      );
    }

    if (hasHalfStar) {
      stars.push(
        <HiOutlineStar key="half" className="h-5 w-5 text-yellow-400 fill-current opacity-50" />
      );
    }

    const emptyStars = 5 - Math.ceil(rating);
    for (let i = 0; i < emptyStars; i++) {
      stars.push(
        <HiOutlineStar key={`empty-${i}`} className="h-5 w-5 text-gray-300" />
      );
    }

    return stars;
  };

  const getStatusBadge = (isActive: boolean) => {
    const statusClass = isActive 
      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
      : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';

    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${statusClass}`}>
        {isActive ? 'Active' : 'Inactive'}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white dark:bg-blackSecondary">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-secondary">
            Service Details
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <HiOutlineX className="h-6 w-6" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Service Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <span className="text-4xl mr-4">{service.icon}</span>
              <div>
                <h4 className="text-2xl font-bold text-gray-900 dark:text-secondary">
                  {service.name}
                </h4>
                <div className="flex items-center mt-1">
                  <div className="flex items-center mr-2">
                    {renderStars(service.rating)}
                  </div>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {service.rating} rating
                  </span>
                </div>
              </div>
            </div>
            {getStatusBadge(service.is_active)}
          </div>

          {/* Service Information */}
          <div className="bg-gray-50 dark:bg-primary-dark rounded-lg p-4">
            <h5 className="text-md font-medium text-gray-900 dark:text-secondary mb-3">
              Service Information
            </h5>
            <div className="space-y-3">
              <div className="flex items-start">
                <HiOutlineTag className="h-5 w-5 text-gray-400 mr-3 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Category</p>
                  <p className="text-sm text-gray-900 dark:text-secondary">{service.category}</p>
                </div>
              </div>
              <div className="flex items-start">
                <HiOutlineCurrencyDollar className="h-5 w-5 text-gray-400 mr-3 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Price</p>
                  <p className="text-sm text-gray-900 dark:text-secondary">{formatFrw(service.price)}</p>
                </div>
              </div>
              <div className="flex items-start">
                <HiOutlineClock className="h-5 w-5 text-gray-400 mr-3 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Duration</p>
                  <p className="text-sm text-gray-900 dark:text-secondary">{service.duration}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="bg-gray-50 dark:bg-primary-dark rounded-lg p-4">
            <h5 className="text-md font-medium text-gray-900 dark:text-secondary mb-3">
              Description
            </h5>
            <p className="text-sm text-gray-900 dark:text-secondary leading-relaxed">
              {service.description}
            </p>
          </div>

          {/* Service ID and Timestamps */}
          <div className="text-xs text-primary/70 dark:text-secondary/80 text-center">
            <p>Service ID: {service.id}</p>
            {service.created_at && (
              <p>Created: {new Date(service.created_at).toLocaleDateString()}</p>
            )}
            {service.updated_at && (
              <p>Last updated: {new Date(service.updated_at).toLocaleDateString()}</p>
            )}
          </div>
        </div>

        {/* Close Button */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-primary dark:text-secondary bg-secondary dark:bg-gray-700 border border-primary/30 dark:border-secondary/30 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ServiceDetails;
