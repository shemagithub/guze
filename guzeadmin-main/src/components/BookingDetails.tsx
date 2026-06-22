import React from 'react';
import { HiOutlineX, HiOutlineCalendar, HiOutlineClock, HiOutlineUser, HiOutlineMail, HiOutlinePhone, HiOutlineDocumentText } from 'react-icons/hi';
import { Booking } from '../api/bookings';

interface BookingDetailsProps {
  isOpen: boolean;
  onClose: () => void;
  booking: Booking | null;
}

const BookingDetails: React.FC<BookingDetailsProps> = ({
  isOpen,
  onClose,
  booking
}) => {
  if (!isOpen || !booking) return null;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long'
    });
  };

  const formatTime = (timeString: string) => {
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const getStatusBadge = (status?: string) => {
    const statusClass = {
      'pending': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
      'confirmed': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
      'cancelled': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
      'completed': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
    }[status || 'pending'] || 'bg-secondary text-gray-800 dark:bg-primary-dark dark:text-gray-300';

    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${statusClass}`}>
        {status || 'pending'}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white dark:bg-blackSecondary">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-secondary">
            Booking Details
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <HiOutlineX className="h-6 w-6" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Booking ID and Status */}
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-lg font-medium text-gray-900 dark:text-secondary">
                Booking #{booking.id}
              </h4>
              <p className="text-sm text-primary/70 dark:text-secondary/80">
                Created: {booking.created_at ? new Date(booking.created_at).toLocaleDateString() : 'N/A'}
              </p>
            </div>
            {getStatusBadge(booking.status)}
          </div>

          {/* Service Information */}
          <div className="bg-gray-50 dark:bg-primary-dark rounded-lg p-4">
            <h5 className="text-md font-medium text-gray-900 dark:text-secondary mb-3">
              Service Information
            </h5>
            <div className="space-y-2">
              <div className="flex items-center">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400 w-32">
                  Service:
                </span>
                <span className="text-sm text-gray-900 dark:text-secondary">
                  {booking.service}
                </span>
              </div>
              <div className="flex items-center">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400 w-32">
                  People:
                </span>
                <span className="text-sm text-gray-900 dark:text-secondary">
                  {booking.number_of_people}
                </span>
              </div>
              {booking.session && (
                <div className="flex items-center">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400 w-32">
                    Session:
                  </span>
                  <span className="text-sm text-gray-900 dark:text-secondary">
                    {booking.session}
                  </span>
                </div>
              )}
              {booking.user_id && (
                <div className="flex items-center">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400 w-32">
                    User ID:
                  </span>
                  <span className="text-sm text-gray-900 dark:text-secondary">
                    #{booking.user_id}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Date and Time */}
          <div className="bg-gray-50 dark:bg-primary-dark rounded-lg p-4">
            <h5 className="text-md font-medium text-gray-900 dark:text-secondary mb-3">
              Schedule
            </h5>
            <div className="space-y-3">
              <div className="flex items-center">
                <HiOutlineCalendar className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-secondary">
                    {formatDate(booking.booking_date)}
                  </p>
                </div>
              </div>
              <div className="flex items-center">
                <HiOutlineClock className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-secondary">
                    {formatTime(booking.booking_time)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Customer Information */}
          <div className="bg-gray-50 dark:bg-primary-dark rounded-lg p-4">
            <h5 className="text-md font-medium text-gray-900 dark:text-secondary mb-3">
              Customer Information
            </h5>
            <div className="space-y-3">
              <div className="flex items-center">
                <HiOutlineUser className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-secondary">
                    {booking.first_name} {booking.last_name}
                  </p>
                </div>
              </div>
              <div className="flex items-center">
                <HiOutlineMail className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-900 dark:text-secondary">
                    {booking.email}
                  </p>
                </div>
              </div>
              {booking.phone && (
                <div className="flex items-center">
                  <HiOutlinePhone className="h-5 w-5 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm text-gray-900 dark:text-secondary">
                      {booking.phone}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Notes */}
          {booking.notes && (
            <div className="bg-gray-50 dark:bg-primary-dark rounded-lg p-4">
              <h5 className="text-md font-medium text-gray-900 dark:text-secondary mb-3">
                Notes
              </h5>
              <div className="flex items-start">
                <HiOutlineDocumentText className="h-5 w-5 text-gray-400 mr-3 mt-0.5" />
                <p className="text-sm text-gray-900 dark:text-secondary">
                  {booking.notes}
                </p>
              </div>
            </div>
          )}

          {/* Last Updated */}
          {booking.updated_at && (
            <div className="text-xs text-primary/70 dark:text-secondary/80 text-center">
              Last updated: {new Date(booking.updated_at).toLocaleString()}
            </div>
          )}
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

export default BookingDetails;
