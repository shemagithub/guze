import React, { useState, useMemo } from 'react';
import { HiOutlinePencil, HiOutlineTrash, HiOutlineEye, HiOutlineArrowUp, HiOutlineArrowDown } from 'react-icons/hi';
import { Booking } from '../api/bookings';

interface BookingsTableProps {
  bookings: Booking[];
  onEdit: (booking: Booking) => void;
  onDelete: (id: number) => void;
  onView: (booking: Booking) => void;
  onStatusChange?: (id: number, newStatus: string) => void;
  loading?: boolean;
}

const BookingsTable: React.FC<BookingsTableProps> = ({
  bookings,
  onEdit,
  onDelete,
  onView,
  onStatusChange,
  loading = false
}) => {
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(null);
  const [sortConfig, setSortConfig] = useState<{ key: keyof Booking | null; direction: 'asc' | 'desc' }>({ key: null, direction: 'asc' });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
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
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusClass}`}>
        {status || 'pending'}
      </span>
    );
  };

  const handleStatusChange = async (bookingId: number, newStatus: string) => {
    if (onStatusChange) {
      try {
        setUpdatingStatusId(bookingId);
        await onStatusChange(bookingId, newStatus);
      } finally {
        setUpdatingStatusId(null);
      }
    }
  };

  const handleSort = (key: keyof Booking) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedBookings = useMemo(() => {
    if (!sortConfig.key) return bookings;

    return [...bookings].sort((a, b) => {
      const aValue = a[sortConfig.key!];
      const bValue = b[sortConfig.key!];

      if (aValue == null && bValue == null) return 0;
      if (aValue == null) return 1;
      if (bValue == null) return -1;

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortConfig.direction === 'asc'
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }

      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortConfig.direction === 'asc' ? aValue - bValue : bValue - aValue;
      }

      // Handle dates
      if (sortConfig.key === 'booking_date' || sortConfig.key === 'created_at' || sortConfig.key === 'updated_at') {
        const aDate = new Date(aValue as string).getTime();
        const bDate = new Date(bValue as string).getTime();
        return sortConfig.direction === 'asc' ? aDate - bDate : bDate - aDate;
      }

      return 0;
    });
  }, [bookings, sortConfig]);

  const SortIcon = ({ columnKey }: { columnKey: keyof Booking }) => {
    if (sortConfig.key !== columnKey) return null;
    return sortConfig.direction === 'asc' 
      ? <HiOutlineArrowUp className="inline ml-1 h-4 w-4" />
      : <HiOutlineArrowDown className="inline ml-1 h-4 w-4" />;
  };

  const handleDeleteClick = (id: number) => {
    setDeleteConfirm(id);
  };

  const handleDeleteConfirm = () => {
    if (deleteConfirm) {
      onDelete(deleteConfirm);
      setDeleteConfirm(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteConfirm(null);
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-blackSecondary rounded-lg shadow overflow-hidden">
        <div className="animate-pulse">
          <div className="px-6 py-4 border-b border-primary/20 dark:border-secondary/20">
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
          </div>
          <div className="p-6">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4 py-4">
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/6"></div>
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/6"></div>
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/6"></div>
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/6"></div>
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/6"></div>
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/6"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="bg-white dark:bg-blackSecondary rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-primary/20 dark:border-secondary/20">
          <h3 className="text-lg font-medium text-gray-900 dark:text-secondary">
            Bookings
          </h3>
        </div>
        <div className="p-6">
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">📅</div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-secondary mb-2">
              No bookings found
            </h3>
            <p className="text-primary/70 dark:text-secondary/80">
              There are no bookings to display at the moment.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="guze-table-section">
        <h3 className="guze-table-title">Bookings ({bookings.length})</h3>
        <div className="guze-table-scroll">
          <table className="guze-table">
            <thead>
              <tr>
                <th 
                  className="px-3 sm:px-4 md:px-6 py-3 text-left text-xs font-medium text-primary/70 dark:text-secondary/80 uppercase tracking-wider cursor-pointer hover:bg-secondary dark:hover:bg-gray-700 whitespace-nowrap"
                  onClick={() => handleSort('id')}
                  style={{ minWidth: '60px' }}
                >
                  <div className="flex items-center">
                    ID
                    <SortIcon columnKey="id" />
                  </div>
                </th>
                <th 
                  className="px-3 sm:px-4 md:px-6 py-3 text-left text-xs font-medium text-primary/70 dark:text-secondary/80 uppercase tracking-wider cursor-pointer hover:bg-secondary dark:hover:bg-gray-700 whitespace-nowrap"
                  onClick={() => handleSort('first_name')}
                  style={{ minWidth: '120px' }}
                >
                  <div className="flex items-center">
                    Customer
                    <SortIcon columnKey="first_name" />
                  </div>
                </th>
                <th 
                  className="px-3 sm:px-4 md:px-6 py-3 text-left text-xs font-medium text-primary/70 dark:text-secondary/80 uppercase tracking-wider cursor-pointer hover:bg-secondary dark:hover:bg-gray-700 whitespace-nowrap"
                  onClick={() => handleSort('service')}
                  style={{ minWidth: '100px' }}
                >
                  <div className="flex items-center">
                    Service
                    <SortIcon columnKey="service" />
                  </div>
                </th>
                <th 
                  className="px-3 sm:px-4 md:px-6 py-3 text-left text-xs font-medium text-primary/70 dark:text-secondary/80 uppercase tracking-wider cursor-pointer hover:bg-secondary dark:hover:bg-gray-700 whitespace-nowrap"
                  onClick={() => handleSort('session')}
                  style={{ minWidth: '100px' }}
                >
                  <div className="flex items-center">
                    Session
                    <SortIcon columnKey="session" />
                  </div>
                </th>
                <th 
                  className="px-3 sm:px-4 md:px-6 py-3 text-left text-xs font-medium text-primary/70 dark:text-secondary/80 uppercase tracking-wider cursor-pointer hover:bg-secondary dark:hover:bg-gray-700 whitespace-nowrap"
                  onClick={() => handleSort('booking_date')}
                  style={{ minWidth: '130px' }}
                >
                  <div className="flex items-center">
                    Date & Time
                    <SortIcon columnKey="booking_date" />
                  </div>
                </th>
                <th 
                  className="px-3 sm:px-4 md:px-6 py-3 text-left text-xs font-medium text-primary/70 dark:text-secondary/80 uppercase tracking-wider cursor-pointer hover:bg-secondary dark:hover:bg-gray-700 whitespace-nowrap"
                  onClick={() => handleSort('number_of_people')}
                  style={{ minWidth: '80px' }}
                >
                  <div className="flex items-center">
                    People
                    <SortIcon columnKey="number_of_people" />
                  </div>
                </th>
                <th 
                  className="px-3 sm:px-4 md:px-6 py-3 text-left text-xs font-medium text-primary/70 dark:text-secondary/80 uppercase tracking-wider cursor-pointer hover:bg-secondary dark:hover:bg-gray-700 whitespace-nowrap"
                  onClick={() => handleSort('status')}
                  style={{ minWidth: '140px' }}
                >
                  <div className="flex items-center">
                    Status
                    <SortIcon columnKey="status" />
                  </div>
                </th>
                <th 
                  className="px-3 sm:px-4 md:px-6 py-3 text-left text-xs font-medium text-primary/70 dark:text-secondary/80 uppercase tracking-wider whitespace-nowrap"
                  style={{ minWidth: '150px' }}
                >
                  Contact
                </th>
                <th 
                  className="px-3 sm:px-4 md:px-6 py-3 text-left text-xs font-medium text-primary/70 dark:text-secondary/80 uppercase tracking-wider whitespace-nowrap"
                  style={{ minWidth: '80px' }}
                >
                  User ID
                </th>
                <th 
                  className="px-3 sm:px-4 md:px-6 py-3 text-right text-xs font-medium text-primary/70 dark:text-secondary/80 uppercase tracking-wider whitespace-nowrap"
                  style={{ minWidth: '120px' }}
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-blackSecondary divide-y divide-gray-200 dark:divide-gray-700">
              {sortedBookings.map((booking) => (
                <tr key={booking.id} className="hover:bg-primary/5 dark:hover:bg-primary/40">
                  <td className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 whitespace-nowrap">
                    <div className="text-xs sm:text-sm font-medium text-gray-900 dark:text-secondary">
                      #{booking.id}
                    </div>
                  </td>
                  <td className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <div className="text-xs sm:text-sm font-medium text-gray-900 dark:text-secondary">
                        {booking.first_name} {booking.last_name}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 whitespace-nowrap">
                    <div className="text-xs sm:text-sm text-gray-900 dark:text-secondary truncate max-w-[100px] sm:max-w-none" title={booking.service}>
                      {booking.service}
                    </div>
                  </td>
                  <td className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 whitespace-nowrap">
                    <div className="text-xs sm:text-sm text-gray-900 dark:text-secondary">
                      {booking.session || '-'}
                    </div>
                  </td>
                  <td className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <div className="text-xs sm:text-sm text-gray-900 dark:text-secondary">
                        {formatDate(booking.booking_date)}
                      </div>
                      <div className="text-xs text-primary/70 dark:text-secondary/80">
                        {formatTime(booking.booking_time)}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 whitespace-nowrap">
                    <div className="text-xs sm:text-sm text-gray-900 dark:text-secondary">
                      {booking.number_of_people}
                    </div>
                  </td>
                  <td className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 whitespace-nowrap">
                    <div className="flex flex-col gap-1">
                      {getStatusBadge(booking.status)}
                      {onStatusChange && (
                        <select
                          value={booking.status || 'pending'}
                          onChange={(e) => handleStatusChange(booking.id, e.target.value)}
                          disabled={updatingStatusId === booking.id}
                          className="text-xs bg-transparent border border-primary/30 dark:border-secondary/30 rounded px-1.5 sm:px-2 py-0.5 sm:py-1 dark:text-secondary text-primary disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 w-full"
                        >
                          <option value="pending" className="text-primary">Pending</option>
                          <option value="confirmed" className="text-primary">Confirmed</option>
                          <option value="completed" className="text-primary">Completed</option>
                          <option value="cancelled" className="text-primary">Cancelled</option>
                        </select>
                      )}
                    </div>
                  </td>
                  <td className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <div className="text-xs sm:text-sm text-gray-900 dark:text-secondary truncate max-w-[140px] sm:max-w-none" title={booking.email}>
                        {booking.email}
                      </div>
                      {booking.phone && (
                        <div className="text-xs text-primary/70 dark:text-secondary/80">
                          {booking.phone}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 whitespace-nowrap">
                    <div className="text-xs sm:text-sm text-primary/70 dark:text-secondary/80">
                      {booking.user_id ? `#${booking.user_id}` : '-'}
                    </div>
                  </td>
                  <td className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end space-x-1 sm:space-x-2">
                      <button
                        onClick={() => onView(booking)}
                        className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 p-1 sm:p-0"
                        title="View details"
                      >
                        <HiOutlineEye className="h-4 w-4 sm:h-5 sm:w-5" />
                      </button>
                      <button
                        onClick={() => onEdit(booking)}
                        className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300 p-1 sm:p-0"
                        title="Edit booking"
                      >
                        <HiOutlinePencil className="h-4 w-4 sm:h-5 sm:w-5" />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(booking.id)}
                        className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 p-1 sm:p-0"
                        title="Delete booking"
                      >
                        <HiOutlineTrash className="h-4 w-4 sm:h-5 sm:w-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 sm:w-96 shadow-lg rounded-md bg-white dark:bg-blackSecondary">
            <div className="mt-3 text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 dark:bg-red-900">
                <HiOutlineTrash className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-secondary mt-4">
                Delete Booking
              </h3>
              <div className="mt-2 px-7 py-3">
                <p className="text-sm text-primary/70 dark:text-secondary/80">
                  Are you sure you want to delete this booking? This action cannot be undone.
                </p>
              </div>
              <div className="items-center px-4 py-3">
                <div className="flex space-x-3">
                  <button
                    onClick={handleDeleteCancel}
                    className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-800 dark:text-gray-200 text-base font-medium rounded-md shadow-sm hover:bg-gray-400 dark:hover:bg-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-300"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDeleteConfirm}
                    className="px-4 py-2 bg-red-600 text-white text-base font-medium rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default BookingsTable;
