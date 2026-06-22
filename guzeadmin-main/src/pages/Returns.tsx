import { useState, useEffect } from 'react';
import { GuzeFilterPanel, GuzeSearchField, PanelSelect } from '../components';

interface ReturnRequest {
  id: number;
  user_id: number;
  order_id: number;
  order_item_id?: number;
  reason: string;
  details?: string;
  status: 'requested' | 'approved' | 'denied' | 'processing' | 'completed';
  admin_notes?: string;
  created_at: string;
  updated_at: string;
  user_name: string;
  user_email: string;
}

interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

const Returns = () => {
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 10,
    total: 0,
    totalPages: 0
  });
  const [filters, setFilters] = useState({
    status: 'all',
    search: ''
  });
  const [draftStatus, setDraftStatus] = useState('all');
  const [selectedReturn, setSelectedReturn] = useState<ReturnRequest | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [statusUpdate, setStatusUpdate] = useState({
    status: 'requested' as ReturnRequest['status'],
    admin_notes: ''
  });

  const fetchReturns = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        pageSize: pagination.pageSize.toString(),
        ...(filters.status !== 'all' && { status: filters.status }),
        ...(filters.search && { search: filters.search })
      });

      const response = await fetch(`https://backend.guzekustomz.com/api/returns?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch returns');
      }

      const data = await response.json();
      if (data.success) {
        setReturns(data.items);
        setPagination(data.pagination);
      } else {
        throw new Error(data.error || 'Failed to fetch returns');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('Error fetching returns:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReturns();
  }, [pagination.page, filters]);

  const handleStatusUpdate = async (returnId: number) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`https://backend.guzekustomz.com/api/returns/${returnId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(statusUpdate)
      });

      if (!response.ok) {
        throw new Error('Failed to update status');
      }

      const data = await response.json();
      if (data.success) {
        setReturns(prev => prev.map(r => r.id === returnId ? data.returnRequest : r));
        setShowModal(false);
        setSelectedReturn(null);
        setStatusUpdate({ status: 'requested', admin_notes: '' });
      } else {
        throw new Error(data.error || 'Failed to update status');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
      console.error('Error updating status:', err);
    }
  };

  const getStatusColor = (status: ReturnRequest['status']) => {
    switch (status) {
      case 'requested': return 'bg-yellow-100 text-yellow-800';
      case 'approved': return 'bg-green-100 text-green-800';
      case 'denied': return 'bg-red-100 text-red-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-secondary text-gray-800';
      default: return 'bg-secondary text-gray-800';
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

  return (
    <div className="guze-page w-full min-w-0 py-4 sm:py-6">
      <div className="guze-page-header mb-6">
        <div>
          <h3 className="guze-page-title mb-2">Returns</h3>
          <p className="text-sm text-gray-600 dark:text-gray-300 sm:text-base">Manage customer returns and statuses.</p>
        </div>
      </div>

        {/* Filters */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <GuzeSearchField
            value={filters.search}
            onChange={(v) => {
              setFilters((prev) => ({ ...prev, search: v }));
              setPagination((prev) => ({ ...prev, page: 1 }));
            }}
            placeholder="Search by reason or details..."
            widthClass="w-full sm:w-72"
          />
          <GuzeFilterPanel
            active={filters.status !== 'all'}
            onApply={() => {
              setFilters((prev) => ({ ...prev, status: draftStatus }));
              setPagination((prev) => ({ ...prev, page: 1 }));
            }}
            onResetAll={() => {
              setDraftStatus('all');
              setFilters({ status: 'all', search: '' });
              setPagination((prev) => ({ ...prev, page: 1 }));
            }}
            sections={[
              {
                id: 'status',
                title: 'Status',
                onReset: () => setDraftStatus('all'),
                children: (
                  <PanelSelect
                    value={draftStatus}
                    onChange={setDraftStatus}
                    options={[
                      { value: 'all', label: 'All status' },
                      { value: 'requested', label: 'Requested' },
                      { value: 'approved', label: 'Approved' },
                      { value: 'denied', label: 'Denied' },
                      { value: 'processing', label: 'Processing' },
                      { value: 'completed', label: 'Completed' },
                    ]}
                  />
                ),
              },
            ]}
          />
        </div>

        {/* Returns Table */}
        <div className="bg-white dark:bg-primary-dark rounded-lg shadow-sm border border-primary/20 dark:border-secondary/20">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-600 dark:text-gray-300">Loading returns...</p>
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <p className="text-red-600 dark:text-red-400">{error}</p>
              <button
                onClick={fetchReturns}
                className="mt-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors"
              >
                Retry
              </button>
            </div>
          ) : returns.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-gray-600 dark:text-gray-300">No returns found.</p>
            </div>
          ) : (
            <>
              <div className="guze-table-scroll table-responsive">
                <div className="guze-table-scroll"><table className="guze-table">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Customer
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Order ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Reason
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Created
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-primary-dark divide-y divide-gray-200 dark:divide-gray-700">
                    {returns.map((returnItem) => (
                      <tr key={returnItem.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-primary dark:text-secondary">
                          #{returnItem.id}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-primary dark:text-secondary">
                          <div>
                            <div className="font-medium">{returnItem.user_name}</div>
                            <div className="text-primary/70 dark:text-secondary/80">{returnItem.user_email}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-primary dark:text-secondary">
                          #{returnItem.order_id}
                          {returnItem.order_item_id && (
                            <div className="text-primary/70 dark:text-secondary/80">Item: #{returnItem.order_item_id}</div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm text-primary dark:text-secondary max-w-xs truncate">
                          {returnItem.reason}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(returnItem.status)}`}>
                            {returnItem.status.charAt(0).toUpperCase() + returnItem.status.slice(1)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-primary/70 dark:text-secondary/80">
                          {formatDate(returnItem.created_at)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => {
                              setSelectedReturn(returnItem);
                              setStatusUpdate({ status: returnItem.status, admin_notes: returnItem.admin_notes || '' });
                              setShowModal(true);
                            }}
                            className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="bg-white dark:bg-primary-dark px-4 py-3 flex items-center justify-between border-t border-primary/20 dark:border-secondary/20 sm:px-6">
                  <div className="flex-1 flex justify-between sm:hidden">
                    <button
                      onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                      disabled={pagination.page === 1}
                      className="relative inline-flex items-center px-4 py-2 border border-primary/30 dark:border-secondary/30 text-sm font-medium rounded-md text-primary dark:text-secondary bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setPagination(prev => ({ ...prev, page: Math.min(prev.totalPages, prev.page + 1) }))}
                      disabled={pagination.page === pagination.totalPages}
                      className="ml-3 relative inline-flex items-center px-4 py-2 border border-primary/30 dark:border-secondary/30 text-sm font-medium rounded-md text-primary dark:text-secondary bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                  <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm text-primary dark:text-secondary">
                        Showing{' '}
                        <span className="font-medium">{(pagination.page - 1) * pagination.pageSize + 1}</span>
                        {' '}to{' '}
                        <span className="font-medium">
                          {Math.min(pagination.page * pagination.pageSize, pagination.total)}
                        </span>
                        {' '}of{' '}
                        <span className="font-medium">{pagination.total}</span>
                        {' '}results
                      </p>
                    </div>
                    <div>
                      <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                        <button
                          onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                          disabled={pagination.page === 1}
                          className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-primary/30 dark:border-secondary/30 bg-white dark:bg-gray-700 text-sm font-medium text-gray-500 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Previous
                        </button>
                        <button
                          onClick={() => setPagination(prev => ({ ...prev, page: Math.min(prev.totalPages, prev.page + 1) }))}
                          disabled={pagination.page === pagination.totalPages}
                          className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-primary/30 dark:border-secondary/30 bg-white dark:bg-gray-700 text-sm font-medium text-gray-500 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Next
                        </button>
                      </nav>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Return Details Modal */}
        {showModal && selectedReturn && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white dark:bg-primary-dark">
              <div className="mt-3">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-primary dark:text-secondary">
                    Return Request #{selectedReturn.id}
                  </h3>
                  <button
                    onClick={() => setShowModal(false)}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    <span className="sr-only">Close</span>
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary">Customer</label>
                      <p className="mt-1 text-sm text-primary dark:text-secondary">{selectedReturn.user_name}</p>
                      <p className="text-sm text-primary/70 dark:text-secondary/80">{selectedReturn.user_email}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary">Order ID</label>
                      <p className="mt-1 text-sm text-primary dark:text-secondary">#{selectedReturn.order_id}</p>
                      {selectedReturn.order_item_id && (
                        <p className="text-sm text-primary/70 dark:text-secondary/80">Item: #{selectedReturn.order_item_id}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary">Reason</label>
                    <p className="mt-1 text-sm text-primary dark:text-secondary">{selectedReturn.reason}</p>
                  </div>

                  {selectedReturn.details && (
                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary">Details</label>
                      <p className="mt-1 text-sm text-primary dark:text-secondary">{selectedReturn.details}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary">Current Status</label>
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(selectedReturn.status)}`}>
                        {selectedReturn.status.charAt(0).toUpperCase() + selectedReturn.status.slice(1)}
                      </span>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary">Created</label>
                      <p className="mt-1 text-sm text-primary dark:text-secondary">{formatDate(selectedReturn.created_at)}</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Update Status
                    </label>
                    <select
                      value={statusUpdate.status}
                      onChange={(e) => setStatusUpdate(prev => ({ ...prev, status: e.target.value as ReturnRequest['status'] }))}
                      className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    >
                      <option value="requested">Requested</option>
                      <option value="approved">Approved</option>
                      <option value="denied">Denied</option>
                      <option value="processing">Processing</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Admin Notes
                    </label>
                    <textarea
                      value={statusUpdate.admin_notes}
                      onChange={(e) => setStatusUpdate(prev => ({ ...prev, admin_notes: e.target.value }))}
                      rows={3}
                      placeholder="Add notes about this return request..."
                      className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 border border-primary/30 dark:border-secondary/30 rounded-md text-sm font-medium text-primary dark:text-secondary bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleStatusUpdate(selectedReturn.id)}
                    className="guze-btn guze-btn-primary guze-btn-sm"
                  >
                    Update Status
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
    </div>
  );
};

export default Returns;


