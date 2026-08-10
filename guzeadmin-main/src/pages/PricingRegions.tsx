import { useState, useEffect } from 'react';
import { HiPencil, HiTrash } from 'react-icons/hi';
import { HiOutlineGlobeAlt } from 'react-icons/hi2';
import { GuzeAddButton, GuzeSearchField, TablePaginationFooter } from '../components';
import { useClientPagination } from '../hooks/useClientPagination';
import { API_BASE_URL } from '../config/api';
import { useConfirmDialog } from '../hooks/useConfirmDialog';

interface PricingRegion {
  id: number;
  continent: string;
  country_code: string | null;
  country_name: string | null;
  price_multiplier: number;
  default_currency: string | null;
  label: string | null;
  is_active: boolean;
}

const CONTINENTS = [
  'Africa',
  'Europe',
  'North America',
  'South America',
  'Asia',
  'Oceania',
  'Antarctica',
];

const CURRENCIES = ['RWF', 'USD', 'EUR', 'GBP', 'CAD', 'KES', 'UGX'];

const emptyForm = {
  continent: 'Africa',
  country_code: '',
  country_name: '',
  price_multiplier: 1,
  default_currency: 'RWF',
  label: '',
  is_active: true,
};

const PricingRegions = () => {
  const [regions, setRegions] = useState<PricingRegion[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingRegion, setEditingRegion] = useState<PricingRegion | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { confirm, confirmDialog } = useConfirmDialog();
  const [formData, setFormData] = useState(emptyForm);

  const fetchRegions = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${API_BASE_URL}/pricing-regions`);
      const data = await response.json();
      if (data.success) {
        setRegions(data.data);
      } else {
        setError(data.message || 'Failed to fetch pricing regions');
      }
    } catch {
      setError('Network error: Failed to fetch pricing regions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegions();
  }, []);

  const filteredRegions = regions.filter((region) => {
    const q = searchTerm.toLowerCase();
    return (
      region.continent.toLowerCase().includes(q) ||
      (region.country_name || '').toLowerCase().includes(q) ||
      (region.country_code || '').toLowerCase().includes(q) ||
      (region.label || '').toLowerCase().includes(q)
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
  } = useClientPagination(filteredRegions);

  const openCreate = () => {
    setEditingRegion(null);
    setFormData(emptyForm);
    setShowModal(true);
  };

  const openEdit = (region: PricingRegion) => {
    setEditingRegion(region);
    setFormData({
      continent: region.continent,
      country_code: region.country_code || '',
      country_name: region.country_name || '',
      price_multiplier: region.price_multiplier,
      default_currency: region.default_currency || 'RWF',
      label: region.label || '',
      is_active: region.is_active,
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      const payload = {
        ...formData,
        country_code: formData.country_code || null,
        country_name: formData.country_name || null,
        label: formData.label || null,
        price_multiplier: Number(formData.price_multiplier),
      };
      const url = editingRegion
        ? `${API_BASE_URL}/pricing-regions/${editingRegion.id}`
        : `${API_BASE_URL}/pricing-regions`;
      const response = await fetch(url, {
        method: editingRegion ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!data.success) {
        setError(data.message || 'Failed to save pricing region');
        return;
      }
      setShowModal(false);
      await fetchRegions();
    } catch {
      setError('Network error while saving');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number, label?: string) => {
    const ok = await confirm({
      title: "Delete pricing region",
      message: (
        <>
          Are you sure you want to delete{" "}
          <span className="font-semibold text-primary dark:text-secondary">
            {label || `region #${id}`}
          </span>
          ?
        </>
      ),
      warning: "This action cannot be undone.",
      confirmLabel: "Delete region",
      variant: "danger",
    });
    if (!ok) return;
    try {
      const response = await fetch(`${API_BASE_URL}/pricing-regions/${id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!data.success) {
        setError(data.message || 'Failed to delete');
        return;
      }
      await fetchRegions();
    } catch {
      setError('Network error while deleting');
    }
  };

  return (
    <div className="p-4 sm:p-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900">
            <HiOutlineGlobeAlt className="text-[#333B8A]" />
            Regional Pricing
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Set price multipliers by continent or country. Base catalog prices are in RWF.
          </p>
        </div>
        <GuzeAddButton onClick={openCreate} label="Add Region" />
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="mb-4">
        <GuzeSearchField
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder="Search continent, country, label..."
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Continent</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Country</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Multiplier</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Currency</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Label</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                    Loading...
                  </td>
                </tr>
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                    No pricing regions found
                  </td>
                </tr>
              ) : (
                paginatedItems.map((region) => (
                  <tr key={region.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{region.continent}</td>
                    <td className="px-4 py-3">
                      {region.country_name
                        ? `${region.country_name}${region.country_code ? ` (${region.country_code})` : ''}`
                        : '— (continent default)'}
                    </td>
                    <td className="px-4 py-3">×{Number(region.price_multiplier).toFixed(3)}</td>
                    <td className="px-4 py-3">{region.default_currency || '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{region.label || '—'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          region.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {region.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(region)}
                        className="mr-2 rounded p-1 text-blue-600 hover:bg-blue-50"
                        aria-label="Edit"
                      >
                        <HiPencil />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(region.id, region.label || region.country_name || region.continent)}
                        className="rounded p-1 text-red-600 hover:bg-red-50"
                        aria-label="Delete"
                      >
                        <HiTrash />
                      </button>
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
          rowsPerPage={rowsPerPage}
          rangeStart={rangeStart}
          rangeEnd={rangeEnd}
          totalItems={totalItems}
          onPageChange={setPage}
          onRowsPerPageChange={setRowsPerPage}
        />
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <h2 className="mb-4 text-lg font-bold">
              {editingRegion ? 'Edit Pricing Region' : 'Add Pricing Region'}
            </h2>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Continent</label>
                <select
                  value={formData.continent}
                  onChange={(e) => setFormData({ ...formData, continent: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2"
                >
                  {CONTINENTS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium">Country code (optional)</label>
                  <input
                    value={formData.country_code}
                    onChange={(e) => setFormData({ ...formData, country_code: e.target.value.toUpperCase() })}
                    placeholder="US"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                    maxLength={2}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Country name (optional)</label>
                  <input
                    value={formData.country_name}
                    onChange={(e) => setFormData({ ...formData, country_name: e.target.value })}
                    placeholder="United States"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </div>
              </div>
              <p className="text-xs text-gray-500">
                Leave country empty for a continent-wide default. Country-specific rules override continent defaults.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium">Price multiplier</label>
                  <input
                    type="number"
                    step="0.001"
                    min="0.1"
                    value={formData.price_multiplier}
                    onChange={(e) =>
                      setFormData({ ...formData, price_multiplier: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Default currency</label>
                  <select
                    value={formData.default_currency}
                    onChange={(e) => setFormData({ ...formData, default_currency: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Label</label>
                <input
                  value={formData.label}
                  onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                  placeholder="Europe (default)"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                />
                Active
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="rounded-lg bg-[#333B8A] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {confirmDialog}
    </div>
  );
};

export default PricingRegions;
