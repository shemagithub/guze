import { HiOutlineClipboardDocument, HiOutlineTrash, HiOutlineEye, HiOutlinePencil, HiArrowPath } from "react-icons/hi2";
import { HiOutlineChevronLeft, HiOutlineChevronRight, HiOutlineX } from "react-icons/hi";
import { GuzeFilterPanel, GuzeSearchField, PanelSelect, TablePaginationFooter, ConfirmDialog } from "../components";
import { useState, useEffect } from "react";
import { useClientPagination } from "../hooks/useClientPagination";
import { 
  getCustomOrders, 
  getCustomOrderById,
  updateCustomOrderStatus,
  deleteCustomOrder,
  quoteCustomOrder,
  markCustomOrderPaid,
  syncCustomOrderPayment,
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
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [quotePrice, setQuotePrice] = useState('');
  const [quoteCurrency, setQuoteCurrency] = useState('RWF');
  const [quoteEta, setQuoteEta] = useState('');
  const [quoteMessage, setQuoteMessage] = useState('');
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);
  const [editingStatus, setEditingStatus] = useState('');
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedImages, setSelectedImages] = useState<CustomOrderImage[]>([]);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: number; name: string } | null>(null);
  const [markPaidConfirm, setMarkPaidConfirm] = useState<{ id: number; name: string } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [markPaidLoading, setMarkPaidLoading] = useState(false);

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

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    totalItems,
    paginatedItems,
  } = useClientPagination(filteredOrders);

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

  const handleDeleteRequest = (order: CustomOrder) => {
    setDeleteConfirm({ id: order.id, name: order.names });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm) return;
    setDeleteLoading(true);
    try {
      await deleteCustomOrder(deleteConfirm.id);
      setSuccess('Custom order deleted successfully!');
      if (selectedOrder?.id === deleteConfirm.id) {
        setShowViewModal(false);
        setSelectedOrder(null);
      }
      setDeleteConfirm(null);
      fetchOrders();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'Error deleting custom order');
      setTimeout(() => setError(''), 3000);
      console.error('Error deleting custom order:', err);
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleMarkPaidRequest = (order: CustomOrder) => {
    setMarkPaidConfirm({ id: order.id, name: order.names });
  };

  const handleMarkPaidConfirm = async () => {
    if (!markPaidConfirm) return;
    setMarkPaidLoading(true);
    try {
      await markCustomOrderPaid(markPaidConfirm.id);
      setSuccess('Order marked as paid.');
      fetchOrders();
      if (selectedOrder?.id === markPaidConfirm.id) {
        const updated = await getCustomOrderById(markPaidConfirm.id);
        setSelectedOrder(updated);
      }
      setMarkPaidConfirm(null);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to mark as paid');
      setTimeout(() => setError(''), 3000);
    } finally {
      setMarkPaidLoading(false);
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

  const handleOpenQuote = (order: CustomOrder) => {
    setSelectedOrder(order);
    setQuotePrice(order.quoted_price ? String(order.quoted_price) : '');
    setQuoteCurrency(order.currency || 'RWF');
    setQuoteEta(order.estimated_completion_date ? order.estimated_completion_date.slice(0, 10) : '');
    setQuoteMessage(order.quote_message || '');
    setShowQuoteModal(true);
  };

  const handleQuoteSubmit = async () => {
    if (!selectedOrder) return;
    const price = Number(quotePrice);
    if (!Number.isFinite(price) || price <= 0) {
      setError('Enter a valid quote amount');
      setTimeout(() => setError(''), 3000);
      return;
    }

    try {
      setQuoteSubmitting(true);
      await quoteCustomOrder(selectedOrder.id, {
        quoted_price: price,
        currency: quoteCurrency,
        estimated_completion_date: quoteEta || undefined,
        quote_message: quoteMessage.trim() || undefined,
      });
      setSuccess('Quote sent to customer. They can pay from their profile.');
      setShowQuoteModal(false);
      setSelectedOrder(null);
      fetchOrders();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to send quote');
      setTimeout(() => setError(''), 3000);
    } finally {
      setQuoteSubmitting(false);
    }
  };

  const handleMarkPaid = (order: CustomOrder) => {
    handleMarkPaidRequest(order);
  };

  const handleSyncPayment = async (id: number) => {
    try {
      const updated = await syncCustomOrderPayment(id);
      setSuccess(
        updated.payment_status === 'paid'
          ? 'Payment synced — order is marked PAID.'
          : 'Payment checked with XentriPay. Status not paid yet.'
      );
      fetchOrders();
      if (selectedOrder?.id === id) {
        setSelectedOrder(updated);
      }
      setTimeout(() => setSuccess(''), 4000);
    } catch (err: any) {
      setError(err.message || 'Failed to sync payment');
      setTimeout(() => setError(''), 4000);
    }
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
      case 'awaiting_payment':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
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

  const formatOrderMoney = (order: CustomOrder) => {
    const amount = Number(order.quoted_price);
    if (!Number.isFinite(amount) || amount <= 0) return '—';
    const currency = order.currency || 'RWF';
    if (currency === 'RWF') return `${Math.round(amount).toLocaleString()} RWF`;
    return `${amount.toLocaleString()} ${currency}`;
  };

  const getPaymentBadge = (order: CustomOrder) => {
    if (order.payment_status === 'paid') {
      return (
        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
          PAID{order.paid_at ? ` · ${new Date(order.paid_at).toLocaleDateString()}` : ''}
        </span>
      );
    }
    if (order.payment_status === 'awaiting_payment') {
      return (
        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-orange-100 text-orange-800">
          AWAITING PAYMENT
        </span>
      );
    }
    if (order.payment_status === 'failed') {
      return (
        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
          FAILED
        </span>
      );
    }
    return <span className="text-xs text-gray-500">Not quoted</span>;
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
                    { value: 'awaiting_payment', label: 'Awaiting Payment' },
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
                      Quote
                    </th>
                    <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Payment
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
                  {paginatedItems.map((order) => {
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
                            <option value="awaiting_payment">AWAITING PAYMENT</option>
                            <option value="in_progress">IN PROGRESS</option>
                            <option value="completed">COMPLETED</option>
                            <option value="cancelled">CANCELLED</option>
                          </select>
                        </td>
                        <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-primary dark:text-secondary">
                            {formatOrderMoney(order)}
                          </div>
                          {order.estimated_completion_date && (
                            <div className="text-xs text-gray-500">
                              ETA {new Date(order.estimated_completion_date).toLocaleDateString()}
                            </div>
                          )}
                        </td>
                        <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                          {getPaymentBadge(order)}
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
                              onClick={() => handleOpenQuote(order)}
                              className="text-orange-600 hover:text-orange-900 dark:text-orange-400 dark:hover:text-orange-300"
                              title="Send quote"
                            >
                              <span className="text-xs font-bold px-1">RWF</span>
                            </button>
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
                              onClick={() => handleDeleteRequest(order)}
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
                {paginatedItems.map((order) => {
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
                              <option value="awaiting_payment">AWAITING PAYMENT</option>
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
                            onClick={() => handleOpenQuote(order)}
                            className="text-orange-600 hover:text-orange-900 dark:text-orange-400 p-1 text-xs font-bold"
                            title="Send quote"
                          >
                            RWF
                          </button>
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
                            onClick={() => handleDeleteRequest(order)}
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

            <TablePaginationFooter
              currentPage={page}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              className="border-t border-gray-200 px-4 dark:border-gray-600"
            />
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
                      {selectedOrder.status.replace(/_/g, ' ').toUpperCase()}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                      Quote amount
                    </label>
                    <p className="text-primary dark:text-secondary">
                      {selectedOrder.quoted_price
                        ? `${Number(selectedOrder.quoted_price).toLocaleString()} ${selectedOrder.currency || 'RWF'}`
                        : 'Not set'}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                      Payment
                    </label>
                    <p className="text-primary dark:text-secondary capitalize">
                      {(selectedOrder.payment_status || 'none').replace(/_/g, ' ')}
                    </p>
                    {selectedOrder.paid_at && (
                      <p className="text-sm text-green-700 mt-1">
                        Paid on {new Date(selectedOrder.paid_at).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>

                {selectedOrder.estimated_completion_date && (
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                      Estimated completion
                    </label>
                    <p className="text-primary dark:text-secondary">
                      {new Date(selectedOrder.estimated_completion_date).toLocaleDateString()}
                    </p>
                  </div>
                )}

                {selectedOrder.quote_message && (
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                      Message to customer
                    </label>
                    <p className="text-primary dark:text-secondary whitespace-pre-wrap">{selectedOrder.quote_message}</p>
                  </div>
                )}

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

                <div>
                  <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                    Shoes
                  </label>
                  <p className="text-primary dark:text-secondary">
                    {selectedOrder.shoe_option === 'own'
                      ? 'Customer’s own shoes (photo provided)'
                      : 'GUZE company shoes (we provide the pair)'}
                  </p>
                </div>

                {selectedOrder.shoe_option === 'own' && selectedOrder.shoe_image_filename && (
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Customer shoe photo
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        handleImageClick(
                          [
                            {
                              id: -1,
                              filename: selectedOrder.shoe_image_filename!,
                              original_filename:
                                selectedOrder.shoe_image_original_filename ||
                                selectedOrder.shoe_image_filename!,
                            },
                          ],
                          0
                        )
                      }
                      className="block max-w-xs"
                    >
                      <img
                        src={`https://backend.guzekustomz.com/customOrderImage/${selectedOrder.shoe_image_filename}`}
                        alt="Customer shoes"
                        className="w-full h-40 object-cover rounded-lg border border-primary/30 dark:border-secondary/30 hover:opacity-90"
                      />
                      <p className="text-xs text-primary/70 dark:text-secondary/80 mt-1 truncate">
                        {selectedOrder.shoe_image_original_filename || 'Shoe photo'}
                      </p>
                    </button>
                  </div>
                )}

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

              <div className="flex flex-wrap justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowViewModal(false);
                    setSelectedOrder(null);
                  }}
                  className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
                >
                  Close
                </button>
                {selectedOrder.payment_status !== 'paid' && selectedOrder.quoted_price && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSyncPayment(selectedOrder.id)}
                      className="px-4 py-2 bg-[#333B8A] hover:bg-[#2a3070] text-white rounded-lg transition-colors"
                    >
                      Sync payment from XentriPay
                    </button>
                    <button
                      type="button"
                      onClick={() => selectedOrder && handleMarkPaid(selectedOrder)}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                    >
                      Mark as paid (manual)
                    </button>
                  </>
                )}
                <button
                  onClick={() => {
                    setShowViewModal(false);
                    handleOpenQuote(selectedOrder);
                  }}
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-colors"
                >
                  {selectedOrder.quoted_price ? 'Update quote' : 'Send quote'}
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

      {/* Quote Modal */}
      {showQuoteModal && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-primary-dark rounded-xl max-w-md w-full">
            <div className="p-6">
              <h3 className="text-2xl font-bold text-primary dark:text-secondary mb-2">
                Send quote — Order #{selectedOrder.id}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
                Customer: {selectedOrder.names} ({selectedOrder.email})
              </p>

              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium mb-1">Amount *</label>
                    <input
                      type="number"
                      min="1"
                      value={quotePrice}
                      onChange={(e) => setQuotePrice(e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg dark:bg-primary-dark"
                      placeholder="150000"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Currency</label>
                    <select
                      value={quoteCurrency}
                      onChange={(e) => setQuoteCurrency(e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg dark:bg-primary-dark"
                    >
                      <option value="RWF">RWF</option>
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="CAD">CAD</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Estimated completion date</label>
                  <input
                    type="date"
                    value={quoteEta}
                    onChange={(e) => setQuoteEta(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-primary-dark"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Message to customer (optional)</label>
                  <textarea
                    rows={3}
                    value={quoteMessage}
                    onChange={(e) => setQuoteMessage(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-primary-dark"
                    placeholder="Details about timeline, materials, or next steps..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowQuoteModal(false);
                    setSelectedOrder(null);
                  }}
                  className="px-4 py-2 text-gray-600"
                >
                  Cancel
                </button>
                <button
                  onClick={handleQuoteSubmit}
                  disabled={quoteSubmitting}
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg disabled:opacity-50"
                >
                  {quoteSubmitting ? 'Sending…' : 'Send quote to customer'}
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
                    <option value="awaiting_payment">Awaiting Payment</option>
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

      <ConfirmDialog
        open={Boolean(deleteConfirm)}
        title="Delete custom order"
        message={
          deleteConfirm ? (
            <>
              Are you sure you want to delete custom order{" "}
              <span className="font-semibold text-primary dark:text-secondary">
                #{deleteConfirm.id}
              </span>{" "}
              for <span className="font-semibold text-primary dark:text-secondary">{deleteConfirm.name}</span>?
            </>
          ) : null
        }
        warning="This action cannot be undone. All reference images and shoe photos will be permanently removed."
        confirmLabel="Delete order"
        cancelLabel="Cancel"
        variant="danger"
        loading={deleteLoading}
        onConfirm={handleDeleteConfirm}
        onCancel={() => !deleteLoading && setDeleteConfirm(null)}
      />

      <ConfirmDialog
        open={Boolean(markPaidConfirm)}
        title="Mark order as paid"
        message={
          markPaidConfirm ? (
            <>
              Mark custom order{" "}
              <span className="font-semibold text-primary dark:text-secondary">
                #{markPaidConfirm.id}
              </span>{" "}
              ({markPaidConfirm.name}) as paid?
            </>
          ) : null
        }
        warning="Production will move to In Progress. The customer will receive a receipt email."
        confirmLabel="Mark as paid"
        cancelLabel="Cancel"
        variant="primary"
        loading={markPaidLoading}
        onConfirm={handleMarkPaidConfirm}
        onCancel={() => !markPaidLoading && setMarkPaidConfirm(null)}
      />
    </div>
  );
};

export default CustomOrders;

