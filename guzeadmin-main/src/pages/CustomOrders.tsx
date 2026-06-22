import { HiOutlineClipboardDocument, HiOutlineTrash, HiOutlineEye, HiOutlinePencil, HiArrowPath } from "react-icons/hi2";
import { HiOutlineChevronLeft, HiOutlineChevronRight, HiOutlineX } from "react-icons/hi";
import { GuzeFilterPanel, GuzeSearchField, PanelSelect } from "../components";
import { useState, useEffect } from "react";
import { 
  getCustomOrders, 
  getCustomOrderById,
  updateCustomOrderStatus,
  deleteCustomOrder,
  CustomOrder,
  CustomOrderImage
} from "../api/customOrders";

const CustomOrders = () => {
  const [orders, setOrders] = useState<CustomOrder[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<CustomOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [draftStatus, setDraftStatus] = useState('');
  
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<CustomOrder | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStatus, setEditingStatus] = useState('');
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedImages, setSelectedImages] = useState<CustomOrderImage[]>([]);

  useEffect(() => {
    fetchOrders();
  }, []);

  // Filter orders based on search and status
  useEffect(() => {
    let filtered = orders;

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(order => 
        order.names?.toLowerCase().includes(query) ||
        order.email?.toLowerCase().includes(query) ||
        order.phone?.toLowerCase().includes(query) ||
        order.idea?.toLowerCase().includes(query) ||
        order.id?.toString().includes(query) ||
        order.status?.toLowerCase().includes(query)
      );
    }

    // Apply status filter
    if (statusFilter) {
      filtered = filtered.filter(order => order.status === statusFilter);
    }

    setFilteredOrders(filtered);
  }, [orders, searchQuery, statusFilter]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getCustomOrders();
      setOrders(data);
    } catch (err: any) {
      setError(err.message || 'Error fetching custom orders');
      console.error('Error fetching custom orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this custom order? This action cannot be undone.')) return;

    try {
      await deleteCustomOrder(id);
      setSuccess('Custom order deleted successfully!');
      fetchOrders();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'Error deleting custom order');
      setTimeout(() => setError(''), 3000);
      console.error('Error deleting custom order:', err);
    }
  };

  const handleView = async (id: number) => {
    try {
      const order = await getCustomOrderById(id);
      setSelectedOrder(order);
      setShowViewModal(true);
    } catch (err: any) {
      setError(err.message || 'Error fetching order details');
      setTimeout(() => setError(''), 3000);
    }
  };

  const handleEdit = (order: CustomOrder) => {
    setSelectedOrder(order);
    setEditingStatus(order.status);
    setShowEditModal(true);
  };

  const handleStatusUpdate = async () => {
    if (!selectedOrder) return;

    try {
      await updateCustomOrderStatus(selectedOrder.id, editingStatus);
      setSuccess('Order status updated successfully!');
      setShowEditModal(false);
      setSelectedOrder(null);
      fetchOrders();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'Error updating order status');
      setTimeout(() => setError(''), 3000);
    }
  };

  const handleStatusChange = async (orderId: number, newStatus: string, currentStatus: string) => {
    // Don't update if status hasn't changed
    if (newStatus === currentStatus) return;

    try {
      await updateCustomOrderStatus(orderId, newStatus);
      setSuccess('Order status updated successfully!');
      fetchOrders();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'Error updating order status');
      setTimeout(() => setError(''), 3000);
      // Revert the change on error
      fetchOrders();
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'reviewing':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'in_progress':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
      case 'completed':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-secondary text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
  };

  const parseImages = (images: CustomOrderImage[] | string): CustomOrderImage[] => {
    if (typeof images === 'string') {
      try {
        return JSON.parse(images);
      } catch {
        return [];
      }
    }
    return Array.isArray(images) ? images : [];
  };

  const handleImageClick = (images: CustomOrderImage[], index: number) => {
    setSelectedImages(images);
    setSelectedImageIndex(index);
    setShowImageModal(true);
  };

  const handleNextImage = () => {
    if (selectedImages.length > 0) {
      setSelectedImageIndex((prev) => (prev + 1) % selectedImages.length);
    }
  };

  const handlePreviousImage = () => {
    if (selectedImages.length > 0) {
      setSelectedImageIndex((prev) => (prev - 1 + selectedImages.length) % selectedImages.length);
    }
  };

  const handleCloseImageModal = () => {
    setShowImageModal(false);
    setSelectedImages([]);
    setSelectedImageIndex(0);
  };

  // Keyboard navigation for image modal
  useEffect(() => {
    if (showImageModal) {
      const handleKeyPress = (e: KeyboardEvent) => {
        if (e.key === 'ArrowLeft') {
          handlePreviousImage();
        } else if (e.key === 'ArrowRight') {
          handleNextImage();
        } else if (e.key === 'Escape') {
          handleCloseImageModal();
        }
      };
      window.addEventListener('keydown', handleKeyPress);
      return () => window.removeEventListener('keydown', handleKeyPress);
    }
  }, [showImageModal, selectedImages.length]);

  return (
    <div className="guze-page w-full min-w-0">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <HiOutlineClipboardDocument className="text-3xl text-blue-600 dark:text-blue-400" />
          <h3 className="text-3xl dark:text-secondary text-primary font-bold max-sm:text-2xl">
            Custom Orders
          </h3>
        </div>
        <p className="text-gray-600 dark:text-gray-400 text-lg max-sm:text-base">
          Manage custom order requests and track their progress
        </p>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="mb-6 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
          {success}
        </div>
      )}
      {error && (
        <div className="mb-6 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Search and Filter Section */}
      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        <GuzeSearchField
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search by name, email, phone, idea, or ID..."
          widthClass="w-full flex-1"
          className="flex-1"
        />
        <GuzeFilterPanel
          active={Boolean(statusFilter)}
          onApply={() => setStatusFilter(draftStatus)}
          onResetAll={() => {
            setDraftStatus('');
            setStatusFilter('');
          }}
          sections={[
            {
              id: 'status',
              title: 'Status',
              onReset: () => setDraftStatus(''),
              children: (
                <PanelSelect
                  value={draftStatus}
                  onChange={setDraftStatus}
                  placeholder="All statuses"
                  options={[
                    { value: 'pending', label: 'Pending' },
                    { value: 'reviewing', label: 'Reviewing' },
                    { value: 'in_progress', label: 'In Progress' },
                    { value: 'completed', label: 'Completed' },
                    { value: 'cancelled', label: 'Cancelled' },
                  ]}
                />
              ),
            },
          ]}
        />
        <button
          onClick={fetchOrders}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium flex items-center gap-2"
        >
          <HiArrowPath className="text-lg" />
          Refresh
        </button>
      </div>

      {/* Custom Orders Table */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <h4 className="text-xl font-bold text-primary dark:text-secondary flex items-center gap-2">
            <HiOutlineClipboardDocument className="text-blue-600" />
            Custom Orders ({filteredOrders.length})
          </h4>
        </div>

        {loading ? (
          <div className="bg-white dark:bg-primary-dark rounded-xl p-8 shadow-lg border border-gray-200 dark:border-gray-600 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading custom orders...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white dark:bg-primary-dark rounded-xl p-8 shadow-lg border border-gray-200 dark:border-gray-600 text-center">
            <HiOutlineClipboardDocument className="text-4xl text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">
              {searchQuery || statusFilter ? 'No orders match your filters' : 'No custom orders yet'}
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-primary-dark rounded-xl shadow-lg border border-gray-200 dark:border-gray-600 overflow-hidden">
            {/* Desktop Table View */}
            <div className="guze-table-scroll table-responsive">
              <table className="guze-table">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      ID
                    </th>
                    <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Customer Name
                    </th>
                    <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Phone
                    </th>
                    <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Images
                    </th>
                    <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Created
                    </th>
                    <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-primary-dark divide-y divide-gray-200 dark:divide-gray-600">
                  {filteredOrders.map((order) => {
                    const images = parseImages(order.images);
                    return (
                      <tr key={order.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-primary dark:text-secondary">
                            #{order.id}
                          </div>
                        </td>
                        <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-primary dark:text-secondary">
                            {order.names}
                          </div>
                        </td>
                        <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-primary dark:text-secondary truncate max-w-[200px]">
                            {order.email}
                          </div>
                        </td>
                        <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-primary dark:text-secondary">
                            {order.phone}
                          </div>
                        </td>
                        <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                          <select
                            value={order.status}
                            onChange={(e) => handleStatusChange(order.id, e.target.value, order.status)}
                            className={`px-2 py-1 text-xs font-semibold rounded-full border-0 cursor-pointer
                              focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1
                              ${getStatusBadgeColor(order.status)}
                              appearance-none bg-transparent
                              hover:opacity-80 transition-opacity`}
                            style={{
                              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3E%3C/svg%3E")`,
                              backgroundRepeat: 'no-repeat',
                              backgroundPosition: 'right 0.25rem center',
                              backgroundSize: '1em 1em',
                              paddingRight: '1.75rem'
                            }}
                          >
                            <option value="pending">PENDING</option>
                            <option value="reviewing">REVIEWING</option>
                            <option value="in_progress">IN PROGRESS</option>
                            <option value="completed">COMPLETED</option>
                            <option value="cancelled">CANCELLED</option>
                          </select>
                        </td>
                        <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-primary dark:text-secondary">
                            {images.length} image{images.length !== 1 ? 's' : ''}
                          </div>
                        </td>
                        <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-primary dark:text-secondary">
                            {formatDate(order.created_at)}
                          </div>
                        </td>
                        <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center gap-2 lg:gap-3">
                            <button
                              onClick={() => handleView(order.id)}
                              className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                              title="View Details"
                            >
                              <HiOutlineEye className="text-lg" />
                            </button>
                            <button
                              onClick={() => handleEdit(order)}
                              className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300"
                              title="Edit Status"
                            >
                              <HiOutlinePencil className="text-lg" />
                            </button>
                            <button
                              onClick={() => handleDelete(order.id)}
                              className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                              title="Delete Order"
                            >
                              <HiOutlineTrash className="text-lg" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile/Tablet Card View */}
            <div className="md:hidden">
              <div className="divide-y divide-gray-200 dark:divide-gray-600">
                {filteredOrders.map((order) => {
                  const images = parseImages(order.images);
                  return (
                    <div key={order.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-semibold text-primary dark:text-secondary">
                              #{order.id}
                            </span>
                            <select
                              value={order.status}
                              onChange={(e) => handleStatusChange(order.id, e.target.value, order.status)}
                              className={`px-2 py-1 text-xs font-semibold rounded-full border-0 cursor-pointer
                                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1
                                ${getStatusBadgeColor(order.status)}
                                appearance-none bg-transparent
                                hover:opacity-80 transition-opacity`}
                              style={{
                                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3E%3C/svg%3E")`,
                                backgroundRepeat: 'no-repeat',
                                backgroundPosition: 'right 0.25rem center',
                                backgroundSize: '1em 1em',
                                paddingRight: '1.75rem'
                              }}
                            >
                              <option value="pending">PENDING</option>
                              <option value="reviewing">REVIEWING</option>
                              <option value="in_progress">IN PROGRESS</option>
                              <option value="completed">COMPLETED</option>
                              <option value="cancelled">CANCELLED</option>
                            </select>
                          </div>
                          <h3 className="text-base font-medium text-primary dark:text-secondary mb-1">
                            {order.names}
                          </h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{order.email}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{order.phone}</p>
                        </div>
                        <div className="flex items-center gap-2 ml-2">
                          <button
                            onClick={() => handleView(order.id)}
                            className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 p-1"
                            title="View Details"
                          >
                            <HiOutlineEye className="text-lg" />
                          </button>
                          <button
                            onClick={() => handleEdit(order)}
                            className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300 p-1"
                            title="Edit Status"
                          >
                            <HiOutlinePencil className="text-lg" />
                          </button>
                          <button
                            onClick={() => handleDelete(order.id)}
                            className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 p-1"
                            title="Delete Order"
                          >
                            <HiOutlineTrash className="text-lg" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs text-primary/70 dark:text-secondary/80 mt-2">
                        <span>{images.length} image{images.length !== 1 ? 's' : ''}</span>
                        <span>{formatDate(order.created_at)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* View Order Modal */}
      {showViewModal && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-primary-dark rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-primary dark:text-secondary">
                  Custom Order Details
                </h3>
                <button
                  onClick={() => {
                    setShowViewModal(false);
                    setSelectedOrder(null);
                  }}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                      Order ID
                    </label>
                    <p className="text-lg text-primary dark:text-secondary">
                      #{selectedOrder.id}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                      Status
                    </label>
                    <span className={`inline-block px-3 py-1 text-sm font-semibold rounded-full ${getStatusBadgeColor(selectedOrder.status)}`}>
                      {selectedOrder.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                    Customer Name
                  </label>
                  <p className="text-lg text-primary dark:text-secondary">
                    {selectedOrder.names}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                      Email
                    </label>
                    <p className="text-primary dark:text-secondary">
                      {selectedOrder.email}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                      Phone
                    </label>
                    <p className="text-primary dark:text-secondary">
                      {selectedOrder.phone}
                    </p>
                  </div>
                </div>

                {selectedOrder.idea && (
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                      Customer Idea / Notes
                    </label>
                    <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                      <p className="text-primary dark:text-secondary whitespace-pre-wrap">
                        {selectedOrder.idea}
                      </p>
                    </div>
                  </div>
                )}

                {(() => {
                  const images = parseImages(selectedOrder.images);
                  return images.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                        Reference Images ({images.length})
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                        {images.map((img, index) => (
                          <div 
                            key={img.id} 
                            className="relative group cursor-pointer"
                            onClick={() => handleImageClick(images, index)}
                          >
                            <img
                              src={`https://backend.guzekustomz.com/customOrderImage/${img.filename}`}
                              alt={img.original_filename}
                              className="w-full h-24 sm:h-32 object-cover rounded-lg border border-primary/30 dark:border-secondary/30 
                                hover:border-blue-500 dark:hover:border-blue-400 transition-all duration-200
                                group-hover:opacity-90"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).style.display = 'none';
                              }}
                            />
                            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 rounded-lg transition-all duration-200 flex items-center justify-center">
                              <HiOutlineEye className="text-white opacity-0 group-hover:opacity-100 text-xl transition-opacity" />
                            </div>
                            <p className="text-xs text-primary/70 dark:text-secondary/80 mt-1 truncate">
                              {img.original_filename}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                      Created
                    </label>
                    <p className="text-primary dark:text-secondary">
                      {formatDate(selectedOrder.created_at)}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                      Last Updated
                    </label>
                    <p className="text-primary dark:text-secondary">
                      {formatDate(selectedOrder.updated_at)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowViewModal(false);
                    setSelectedOrder(null);
                  }}
                  className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    setShowViewModal(false);
                    handleEdit(selectedOrder);
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  Edit Status
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Status Modal */}
      {showEditModal && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-primary-dark rounded-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-primary dark:text-secondary">
                  Update Order Status
                </h3>
                <button
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedOrder(null);
                  }}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                    Order ID: #{selectedOrder.id}
                  </label>
                  <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                    Customer: {selectedOrder.names}
                  </label>
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                    Status
                  </label>
                  <select
                    value={editingStatus}
                    onChange={(e) => setEditingStatus(e.target.value)}
                    className="w-full px-4 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg 
                      dark:bg-primary-dark bg-white dark:text-secondary text-primary 
                      focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="pending">Pending</option>
                    <option value="reviewing">Reviewing</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedOrder(null);
                  }}
                  className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleStatusUpdate}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  Update Status
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full Screen Image Modal */}
      {showImageModal && selectedImages.length > 0 && (
        <div className="fixed inset-0 bg-black bg-opacity-95 z-[60] flex items-center justify-center">
          {/* Close Button */}
          <button
            onClick={handleCloseImageModal}
            className="absolute top-4 right-4 z-10 text-white hover:text-gray-300 transition-colors
              bg-black bg-opacity-50 rounded-full p-2 hover:bg-opacity-70"
            title="Close (ESC)"
          >
            <HiOutlineX className="text-2xl sm:text-3xl" />
          </button>

          {/* Previous Button */}
          {selectedImages.length > 1 && (
            <button
              onClick={handlePreviousImage}
              className="absolute left-2 sm:left-4 top-1/2 transform -translate-y-1/2 z-10
                text-white hover:text-gray-300 transition-colors
                bg-black bg-opacity-50 rounded-full p-2 sm:p-3 hover:bg-opacity-70
                flex items-center justify-center"
              title="Previous (?)"
            >
              <HiOutlineChevronLeft className="text-2xl sm:text-3xl" />
            </button>
          )}

          {/* Next Button */}
          {selectedImages.length > 1 && (
            <button
              onClick={handleNextImage}
              className="absolute right-2 sm:right-4 top-1/2 transform -translate-y-1/2 z-10
                text-white hover:text-gray-300 transition-colors
                bg-black bg-opacity-50 rounded-full p-2 sm:p-3 hover:bg-opacity-70
                flex items-center justify-center"
              title="Next (?)"
            >
              <HiOutlineChevronRight className="text-2xl sm:text-3xl" />
            </button>
          )}

          {/* Image Container */}
          <div className="relative w-full h-full flex items-center justify-center p-4 sm:p-8">
            <div className="max-w-7xl max-h-full flex flex-col items-center">
              <img
                src={`https://backend.guzekustomz.com/customOrderImage/${selectedImages[selectedImageIndex]?.filename}`}
                alt={selectedImages[selectedImageIndex]?.original_filename || 'Image'}
                className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" fill="%23999"%3EImage not found%3C/text%3E%3C/svg%3E';
                }}
              />
              
              {/* Image Info */}
              <div className="mt-4 text-center">
                <p className="text-white text-sm sm:text-base font-medium mb-1">
                  {selectedImages[selectedImageIndex]?.original_filename}
                </p>
                {selectedImages.length > 1 && (
                  <p className="text-gray-400 text-xs sm:text-sm">
                    {selectedImageIndex + 1} of {selectedImages.length}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Thumbnail Navigation (Desktop) */}
          {selectedImages.length > 1 && (
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-10
              hidden md:flex gap-2 max-w-[90%] overflow-x-auto px-4 py-2
              bg-black bg-opacity-50 rounded-lg">
              {selectedImages.map((img, index) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImageIndex(index)}
                  className={`flex-shrink-0 w-16 h-16 rounded overflow-hidden border-2 transition-all
                    ${index === selectedImageIndex 
                      ? 'border-blue-500 scale-110' 
                      : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                >
                  <img
                    src={`https://backend.guzekustomz.com/customOrderImage/${img.filename}`}
                    alt={`Thumbnail ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CustomOrders;

