import { API_BASE_URL } from '../config/api';
import { useState, useEffect } from 'react';
import { HiPencil, HiTrash, HiRefresh } from 'react-icons/hi';
import { GuzeAddButton, GuzeFilterPanel, GuzeSearchField, PanelSelect, TablePaginationFooter } from '../components';
import { HiOutlineTicket } from 'react-icons/hi2';
import { formatFrw } from '../utils/currency';
import { useClientPagination } from '../hooks/useClientPagination';
import { useConfirmDialog } from '../hooks/useConfirmDialog';

interface Coupon {
  id: number;
  code: string;
  name: string;
  description: string;
  type: 'percentage' | 'fixed';
  value: number;
  min_amount?: number;
  max_discount?: number;
  usage_limit?: number;
  used_count: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

const Coupons = () => {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive' | 'expired'>('all');
  const [draftFilterStatus, setDraftFilterStatus] = useState<'all' | 'active' | 'inactive' | 'expired'>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { confirm, confirmDialog } = useConfirmDialog();
  const [stats, setStats] = useState({
    total_coupons: 0,
    active_coupons: 0,
    total_usage: 0,
    expired_coupons: 0
  });
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: '',
    type: 'percentage' as 'percentage' | 'fixed',
    value: 0,
    minAmount: 0,
    maxDiscount: 0,
    usageLimit: 0,
    startDate: '',
    endDate: '',
    isActive: true
  });

  // API functions
  const COUPONS_API = `${API_BASE_URL}/coupons`;

  const fetchCoupons = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (filterStatus !== 'all') params.append('status', filterStatus);
      
      const response = await fetch(`${COUPONS_API}?${params}`);
      const data = await response.json();
      
      if (data.success) {
        setCoupons(data.data);
      } else {
        setError(data.message || 'Failed to fetch coupons');
      }
    } catch (err) {
      setError('Network error: Failed to fetch coupons');
      console.error('Error fetching coupons:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`${COUPONS_API}/stats`);
      const data = await response.json();
      
      if (data.success) {
        setStats(data.data);
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  // Load data on component mount and when filters change
  useEffect(() => {
    fetchCoupons();
    fetchStats();
  }, [searchTerm, filterStatus]);

  // No need for client-side filtering since backend handles it
  const filteredCoupons = coupons;

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    totalItems,
    paginatedItems,
  } = useClientPagination(filteredCoupons);

  const handleCreateCoupon = () => {
    setEditingCoupon(null);
    setFormData({
      code: '',
      name: '',
      description: '',
      type: 'percentage',
      value: 0,
      minAmount: 0,
      maxDiscount: 0,
      usageLimit: 0,
      startDate: '',
      endDate: '',
      isActive: true
    });
    setShowModal(true);
  };

  const handleEditCoupon = (coupon: Coupon) => {
    setEditingCoupon(coupon);
    setFormData({
      code: coupon.code,
      name: coupon.name,
      description: coupon.description,
      type: coupon.type,
      value: coupon.value,
      minAmount: coupon.min_amount || 0,
      maxDiscount: coupon.max_discount || 0,
      usageLimit: coupon.usage_limit || 0,
      startDate: coupon.start_date,
      endDate: coupon.end_date,
      isActive: coupon.is_active
    });
    setShowModal(true);
  };

  const handleSaveCoupon = async () => {
    try {
      setSaving(true);
      setError(null);

      const payload = {
        code: formData.code,
        name: formData.name,
        description: formData.description,
        type: formData.type,
        value: formData.value,
        minAmount: formData.minAmount,
        maxDiscount: formData.maxDiscount,
        usageLimit: formData.usageLimit,
        startDate: formData.startDate,
        endDate: formData.endDate,
        isActive: formData.isActive
      };

      let response;
      if (editingCoupon) {
        // Update existing coupon
        response = await fetch(`${COUPONS_API}/${editingCoupon.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        // Create new coupon
        response = await fetch(`${COUPONS_API}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      const data = await response.json();

      if (data.success) {
        setShowModal(false);
        // Refresh the coupons list
        await fetchCoupons();
        await fetchStats();
      } else {
        setError(data.message || 'Failed to save coupon');
      }
    } catch (err) {
      setError('Network error: Failed to save coupon');
      console.error('Error saving coupon:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCoupon = async (id: number, code?: string) => {
    const ok = await confirm({
      title: "Delete coupon",
      message: (
        <>
          Are you sure you want to delete coupon{" "}
          <span className="font-semibold text-primary dark:text-secondary">
            {code || `#${id}`}
          </span>
          ?
        </>
      ),
      warning: "This action cannot be undone.",
      confirmLabel: "Delete coupon",
      variant: "danger",
    });
    if (!ok) return;

    try {
      setError(null);
      const response = await fetch(`${COUPONS_API}/${id}`, {
        method: 'DELETE'
      });
      
      const data = await response.json();
      
      if (data.success) {
        await fetchCoupons();
        await fetchStats();
      } else {
        setError(data.message || 'Failed to delete coupon');
      }
    } catch (err) {
      setError('Network error: Failed to delete coupon');
      console.error('Error deleting coupon:', err);
    }
  };

  const toggleCouponStatus = async (id: number) => {
    try {
      setError(null);
      const response = await fetch(`${COUPONS_API}/${id}/toggle-status`, {
        method: 'PATCH'
      });
      
      const data = await response.json();
      
      if (data.success) {
        // Refresh the coupons list
        await fetchCoupons();
        await fetchStats();
      } else {
        setError(data.message || 'Failed to update coupon status');
      }
    } catch (err) {
      setError('Network error: Failed to update coupon status');
      console.error('Error toggling coupon status:', err);
    }
  };

  const getStatusBadge = (coupon: Coupon) => {
    if (!coupon.is_active) {
      return <span className="px-2 py-1 text-xs font-medium bg-secondary text-gray-800 rounded-full">Inactive</span>;
    }
    if (new Date(coupon.end_date) <= new Date()) {
      return <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">Expired</span>;
    }
    return <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">Active</span>;
  };

  const getUsagePercentage = (coupon: Coupon) => {
    if (!coupon.usage_limit) return 0;
    return Math.round((coupon.used_count / coupon.usage_limit) * 100);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-6">
      <style>{`
        .scrollbar-thin {
          scrollbar-width: thin;
        }
        .scrollbar-thumb-gray-300::-webkit-scrollbar-thumb {
          background-color: #d1d5db;
          border-radius: 0.375rem;
        }
        .scrollbar-track-gray-100::-webkit-scrollbar-track {
          background-color: #f3f4f6;
        }
        .scrollbar-thin::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
      `}</style>
      {/* Header */}
      <div className="mb-4 sm:mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 mb-2">
          <div className="flex items-center space-x-3">
            <HiOutlineTicket className="text-2xl sm:text-3xl text-blue-600" />
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Coupon Management</h1>
          </div>
        </div>
        <p className="text-sm sm:text-base text-gray-600">Manage discount coupons and promotional codes</p>
        
        {/* Error Display */}
        {error && (
          <div className="mt-3 sm:mt-4 p-3 sm:p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            <div className="flex items-start">
              <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <span className="text-sm sm:text-base">{error}</span>
            </div>
          </div>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 mb-4 sm:mb-6">
        <div className="bg-white p-3 sm:p-4 lg:p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-1.5 sm:p-2 bg-blue-100 rounded-lg flex-shrink-0">
              <HiOutlineTicket className="text-lg sm:text-xl lg:text-2xl text-blue-600" />
            </div>
            <div className="ml-2 sm:ml-3 lg:ml-4 min-w-0">
              <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">Total Coupons</p>
              <p className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900">{stats.total_coupons}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-3 sm:p-4 lg:p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-1.5 sm:p-2 bg-green-100 rounded-lg flex-shrink-0">
              <HiOutlineTicket className="text-lg sm:text-xl lg:text-2xl text-green-600" />
            </div>
            <div className="ml-2 sm:ml-3 lg:ml-4 min-w-0">
              <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">Active</p>
              <p className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900">{stats.active_coupons}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-3 sm:p-4 lg:p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-1.5 sm:p-2 bg-yellow-100 rounded-lg flex-shrink-0">
              <HiOutlineTicket className="text-lg sm:text-xl lg:text-2xl text-yellow-600" />
            </div>
            <div className="ml-2 sm:ml-3 lg:ml-4 min-w-0">
              <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">Usage</p>
              <p className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900">{stats.total_usage}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-3 sm:p-4 lg:p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-1.5 sm:p-2 bg-red-100 rounded-lg flex-shrink-0">
              <HiOutlineTicket className="text-lg sm:text-xl lg:text-2xl text-red-600" />
            </div>
            <div className="ml-2 sm:ml-3 lg:ml-4 min-w-0">
              <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">Expired</p>
              <p className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900">{stats.expired_coupons}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Actions */}
      <div className="bg-white p-3 sm:p-4 lg:p-6 rounded-lg shadow-sm border mb-4 sm:mb-6">
        <div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:space-x-3 lg:space-x-4">
            <GuzeSearchField
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Search coupons..."
              widthClass="w-full sm:w-64"
            />
            
            <GuzeFilterPanel
              active={filterStatus !== 'all'}
              onApply={() => setFilterStatus(draftFilterStatus)}
              onResetAll={() => {
                setDraftFilterStatus('all');
                setFilterStatus('all');
              }}
              sections={[
                {
                  id: 'status',
                  title: 'Status',
                  onReset: () => setDraftFilterStatus('all'),
                  children: (
                    <PanelSelect
                      value={draftFilterStatus}
                      onChange={(v) => setDraftFilterStatus(v as typeof filterStatus)}
                      options={[
                        { value: 'all', label: 'All coupons' },
                        { value: 'active', label: 'Active' },
                        { value: 'inactive', label: 'Inactive' },
                        { value: 'expired', label: 'Expired' },
                      ]}
                    />
                  ),
                },
              ]}
            />
          </div>
          
          <div className="flex space-x-2">
            <button
              onClick={() => { fetchCoupons(); fetchStats(); }}
              className="flex items-center justify-center space-x-2 bg-gray-600 text-white px-3 py-2 rounded-lg hover:bg-gray-700 transition-colors text-sm font-medium"
              title="Refresh data"
            >
              <HiRefresh className="text-base sm:text-lg" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <GuzeAddButton onClick={handleCreateCoupon} label="Create coupon" className="hidden sm:inline-flex" />
            <GuzeAddButton onClick={handleCreateCoupon} label="Create coupon" fixed />
          </div>
        </div>
      </div>

      {/* Coupons Table */}
      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div className="guze-table-scroll table-responsive">
          <div className="guze-table-scroll"><table className="guze-table">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 sm:px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[120px]">
                  Coupon
                </th>
                <th className="px-3 sm:px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[100px]">
                  Type & Value
                </th>
                <th className="px-3 sm:px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[100px]">
                  Usage
                </th>
                <th className="px-3 sm:px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[120px]">
                  Validity
                </th>
                <th className="px-3 sm:px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[80px]">
                  Status
                </th>
                <th className="px-3 sm:px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[120px]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredCoupons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 sm:px-4 lg:px-6 py-8 text-center">
                    <div className="flex flex-col items-center space-y-2">
                      <HiOutlineTicket className="text-4xl text-gray-300" />
                      <p className="text-sm text-gray-500">No coupons found</p>
                      <button
                        onClick={handleCreateCoupon}
                        className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                      >
                        Create your first coupon
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedItems.map((coupon) => (
                <tr key={coupon.id} className="hover:bg-gray-50">
                  <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 whitespace-nowrap">
                    <div>
                      <div className="text-xs sm:text-sm font-medium text-gray-900 truncate max-w-[100px] sm:max-w-none">{coupon.code}</div>
                      <div className="text-xs sm:text-sm text-gray-500 truncate max-w-[100px] sm:max-w-none">{coupon.name}</div>
                    </div>
                  </td>
                  <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 whitespace-nowrap">
                    <div className="text-xs sm:text-sm text-gray-900 font-medium">
                      {coupon.type === 'percentage' ? `${coupon.value}%` : formatFrw(coupon.value)}
                    </div>
                    <div className="text-xs text-gray-500">
                      {coupon.min_amount && `Min: ${formatFrw(coupon.min_amount)}`}
                    </div>
                  </td>
                  <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 whitespace-nowrap">
                    <div className="text-xs sm:text-sm text-gray-900">
                      {coupon.used_count} / {coupon.usage_limit || '8'}
                    </div>
                    {coupon.usage_limit && (
                      <div className="w-full bg-gray-200 rounded-full h-1.5 sm:h-2 mt-1">
                        <div 
                          className="bg-blue-600 h-1.5 sm:h-2 rounded-full transition-all duration-300" 
                          style={{ width: `${getUsagePercentage(coupon)}%` }}
                        ></div>
                      </div>
                    )}
                  </td>
                  <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-gray-500">
                    <div className="truncate max-w-[100px] sm:max-w-none">{new Date(coupon.start_date).toLocaleDateString()}</div>
                    <div className="truncate max-w-[100px] sm:max-w-none">to {new Date(coupon.end_date).toLocaleDateString()}</div>
                  </td>
                  <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 whitespace-nowrap">
                    {getStatusBadge(coupon)}
                  </td>
                  <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 whitespace-nowrap text-xs sm:text-sm font-medium">
                    <div className="flex flex-col sm:flex-row space-y-1 sm:space-y-0 sm:space-x-2">
                      <button
                        onClick={() => handleEditCoupon(coupon)}
                        className="text-blue-600 hover:text-blue-900 p-1 rounded hover:bg-blue-50 transition-colors"
                        title="Edit coupon"
                      >
                        <HiPencil className="text-sm sm:text-base" />
                      </button>
                      <button
                        onClick={() => toggleCouponStatus(coupon.id)}
                        className={`p-1 rounded transition-colors text-xs sm:text-sm ${
                          coupon.is_active 
                            ? 'text-yellow-600 hover:text-yellow-900 hover:bg-yellow-50' 
                            : 'text-green-600 hover:text-green-900 hover:bg-green-50'
                        }`}
                        title={coupon.is_active ? 'Deactivate coupon' : 'Activate coupon'}
                      >
                        {coupon.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        onClick={() => handleDeleteCoupon(coupon.id, coupon.code)}
                        className="text-red-600 hover:text-red-900 p-1 rounded hover:bg-red-50 transition-colors"
                        title="Delete coupon"
                      >
                        <HiTrash className="text-sm sm:text-base" />
                      </button>
                    </div>
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
        </div>

        <TablePaginationFooter
          currentPage={page}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          className="border-t border-gray-200 px-4 py-3"
        />
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-3 sm:p-4">
          <div className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-2xl max-h-[95vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                {editingCoupon ? 'Edit Coupon' : 'Create New Coupon'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Coupon Code</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({...formData, code: e.target.value.toUpperCase()})}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., WELCOME10"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Coupon Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Welcome Discount"
                />
              </div>
              
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={2}
                  placeholder="Describe the coupon..."
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Discount Type</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({...formData, type: e.target.value as 'percentage' | 'fixed'})}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="percentage">Percentage</option>
                  <option value="fixed">Fixed Amount</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {formData.type === 'percentage' ? 'Percentage (%)' : 'Amount ($)'}
                </label>
                <input
                  type="number"
                  value={formData.value}
                  onChange={(e) => setFormData({...formData, value: parseFloat(e.target.value) || 0})}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                  step={formData.type === 'percentage' ? '1' : '0.01'}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Minimum Amount ($)</label>
                <input
                  type="number"
                  value={formData.minAmount}
                  onChange={(e) => setFormData({...formData, minAmount: parseFloat(e.target.value) || 0})}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                  step="0.01"
                />
              </div>
              
              {formData.type === 'percentage' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Max Discount ($)</label>
                  <input
                    type="number"
                    value={formData.maxDiscount}
                    onChange={(e) => setFormData({...formData, maxDiscount: parseFloat(e.target.value) || 0})}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min="0"
                    step="0.01"
                  />
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Usage Limit</label>
                <input
                  type="number"
                  value={formData.usageLimit}
                  onChange={(e) => setFormData({...formData, usageLimit: parseInt(e.target.value) || 0})}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({...formData, startDate: e.target.value})}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                <input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({...formData, endDate: e.target.value})}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div className="sm:col-span-2">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({...formData, isActive: e.target.checked})}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Active</span>
                </label>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row justify-end space-y-2 sm:space-y-0 sm:space-x-3 mt-4 sm:mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="w-full sm:w-auto px-4 py-2 text-sm text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveCoupon}
                disabled={saving}
                className="w-full sm:w-auto px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                {saving && (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                )}
                <span>{editingCoupon ? 'Update' : 'Create'} Coupon</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDialog}
    </div>
  );
};

export default Coupons;
