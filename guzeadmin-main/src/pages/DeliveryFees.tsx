import { useState, useEffect } from 'react';
import { HiPencil, HiTrash } from 'react-icons/hi';
import { HiOutlineTruck } from 'react-icons/hi2';
import { GuzeAddButton, GuzeSearchField, TablePaginationFooter } from '../components';
import { formatFrw } from '../utils/currency';
import { useClientPagination } from '../hooks/useClientPagination';
import { API_BASE_URL } from '../config/api';
import { useConfirmDialog } from '../hooks/useConfirmDialog';

interface DeliveryFee {
  id: number;
  country_code: string | null;
  country_name: string;
  fee: number;
  min_order_amount: number;
  free_shipping_min: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

const emptyForm = {
  country_code: '',
  country_name: '',
  fee: 0,
  min_order_amount: 0,
  free_shipping_min: '',
  is_active: true,
};

const DeliveryFees = () => {
  const [fees, setFees] = useState<DeliveryFee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingFee, setEditingFee] = useState<DeliveryFee | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const { confirm, confirmDialog } = useConfirmDialog();

  const fetchFees = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${API_BASE_URL}/delivery-fees`);
      const data = await response.json();
      if (data.success) {
        setFees(data.data);
      } else {
        setError(data.message || 'Failed to fetch delivery fees');
      }
    } catch {
      setError('Network error: Failed to fetch delivery fees');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFees();
  }, []);

  const filteredFees = fees.filter((fee) => {
    const q = searchTerm.toLowerCase();
    return (
      fee.country_name.toLowerCase().includes(q) ||
      (fee.country_code || '').toLowerCase().includes(q)
    );
  });

  const {
    page,
    setPage,
    rowsPerPage,
    setRowsPerPage,
    paginatedItems,
    totalPages,
    rangeStart,
    rangeEnd,
    totalItems,
  } = useClientPagination(filteredFees);

  const openCreate = () => {
    setEditingFee(null);
    setFormData(emptyForm);
    setShowModal(true);
  };

  const openEdit = (fee: DeliveryFee) => {
    setEditingFee(fee);
    setFormData({
      country_code: fee.country_code || '',
      country_name: fee.country_name,
      fee: fee.fee,
      min_order_amount: fee.min_order_amount,
      free_shipping_min: fee.free_shipping_min != null ? String(fee.free_shipping_min) : '',
      is_active: fee.is_active,
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.country_name.trim()) {
      setError('Country name is required');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      const payload = {
        country_code: formData.country_code.trim() || null,
        country_name: formData.country_name.trim(),
        fee: Number(formData.fee),
        min_order_amount: Number(formData.min_order_amount) || 0,
        free_shipping_min:
          formData.free_shipping_min !== '' ? Number(formData.free_shipping_min) : null,
        is_active: formData.is_active,
      };

      const url = editingFee
        ? `${API_BASE_URL}/delivery-fees/${editingFee.id}`
        : `${API_BASE_URL}/delivery-fees`;
      const response = await fetch(url, {
        method: editingFee ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        setError(data.message || 'Failed to save delivery fee');
        return;
      }
      setShowModal(false);
      await fetchFees();
    } catch {
      setError('Network error while saving');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number, label?: string) => {
    const ok = await confirm({
      title: "Delete delivery fee",
      message: (
        <>
          Are you sure you want to delete the delivery fee rule for{" "}
          <span className="font-semibold text-primary dark:text-secondary">
            {label || `#${id}`}
          </span>
          ?
        </>
      ),
      warning: "This action cannot be undone.",
      confirmLabel: "Delete rule",
      variant: "danger",
    });
    if (!ok) return;
    try {
      const response = await fetch(`${API_BASE_URL}/delivery-fees/${id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok || !data.success) {
        setError(data.message || 'Failed to delete');
        return;
      }
      await fetchFees();
    } catch {
      setError('Network error while deleting');
    }
  };

  return (
    <div className="p-4 sm:p-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <HiOutlineTruck className="text-3xl text-[#3F4491]" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Delivery Fees</h1>
            <p className="text-sm text-gray-600">
              Set delivery fees by country. Use min order amount for price tiers and free shipping
              threshold for orders above a value.
            </p>
          </div>
        </div>
        <GuzeAddButton onClick={openCreate} label="Add delivery fee" />
      </div>

      <div className="mb-4 max-w-md">
        <GuzeSearchField
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder="Search by country..."
        />
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Country</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Code</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Fee</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Min order</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Free shipping from</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                    Loading delivery fees...
                  </td>
                </tr>
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                    No delivery fees found.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((fee) => (
                  <tr key={fee.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{fee.country_name}</td>
                    <td className="px-4 py-3 text-gray-600">{fee.country_code || '—'}</td>
                    <td className="px-4 py-3 text-gray-900">{formatFrw(fee.fee)}</td>
                    <td className="px-4 py-3 text-gray-600">
                      {fee.min_order_amount > 0 ? formatFrw(fee.min_order_amount) : 'Any'}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {fee.free_shipping_min != null ? formatFrw(fee.free_shipping_min) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                          fee.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {fee.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(fee)}
                          className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                          title="Edit"
                        >
                          <HiPencil />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(fee.id, fee.country_name)}
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                          title="Delete"
                        >
                          <HiTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <TablePaginationFooter
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={setRowsPerPage}
          rangeStart={rangeStart}
          rangeEnd={rangeEnd}
          totalItems={totalItems}
        />
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <h2 className="mb-4 text-xl font-bold text-gray-900">
              {editingFee ? 'Edit delivery fee' : 'Add delivery fee'}
            </h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Country name *
                  </label>
                  <input
                    type="text"
                    value={formData.country_name}
                    onChange={(e) => setFormData({ ...formData, country_name: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                    placeholder="Rwanda"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">ISO code</label>
                  <input
                    type="text"
                    value={formData.country_code}
                    onChange={(e) => setFormData({ ...formData, country_code: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                    placeholder="RW"
                    maxLength={2}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Delivery fee (FRW) *
                </label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={formData.fee}
                  onChange={(e) => setFormData({ ...formData, fee: Number(e.target.value) })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Min order amount for this tier (FRW)
                </label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={formData.min_order_amount}
                  onChange={(e) =>
                    setFormData({ ...formData, min_order_amount: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Add multiple rows for the same country with different min amounts to create price
                  tiers.
                </p>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Free shipping when order subtotal reaches (FRW)
                </label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={formData.free_shipping_min}
                  onChange={(e) =>
                    setFormData({ ...formData, free_shipping_min: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2"
                  placeholder="Leave empty for no free shipping"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                />
                Active
              </label>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#3F4491] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
                >
                  {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {confirmDialog}
    </div>
  );
};

export default DeliveryFees;
