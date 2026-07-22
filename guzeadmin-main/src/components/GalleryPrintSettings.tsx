import { HiOutlinePlus, HiOutlineRefresh, HiTrash } from 'react-icons/hi';
import {
  DEFAULT_GALLERY_PRINT_FORM,
  DEFAULT_PRINT_SIZES,
  GalleryPrintFormData,
  PrintSizeOption,
} from '../utils/galleryPrintDefaults';
import { formatFrw } from '../utils/currency';

interface GalleryPrintSettingsProps {
  value: GalleryPrintFormData;
  onChange: (next: GalleryPrintFormData) => void;
}

const GalleryPrintSettings = ({ value, onChange }: GalleryPrintSettingsProps) => {
  const patch = (partial: Partial<GalleryPrintFormData>) => {
    onChange({ ...value, ...partial });
  };

  const updateSize = (index: number, partial: Partial<PrintSizeOption>) => {
    const sizes = value.print_sizes.map((row, i) =>
      i === index ? { ...row, ...partial } : row
    );
    patch({ print_sizes: sizes });
  };

  const addSize = () => {
    patch({
      print_sizes: [
        ...value.print_sizes,
        {
          id: `size-${value.print_sizes.length + 1}`,
          label: 'New size',
          price_rwf: 50000,
          enabled: true,
        },
      ],
    });
  };

  const removeSize = (index: number) => {
    if (value.print_sizes.length <= 1) return;
    patch({ print_sizes: value.print_sizes.filter((_, i) => i !== index) });
  };

  const resetDefaults = () => {
    onChange({ ...DEFAULT_GALLERY_PRINT_FORM, print_sizes: [...DEFAULT_PRINT_SIZES] });
  };

  return (
    <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-600 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-xl font-bold text-primary dark:text-secondary">Print copy settings</h3>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
            All prices are in Rwandan Francs (RWF). Customers see converted prices based on their
            selected currency on the storefront.
          </p>
        </div>
        <button
          type="button"
          onClick={resetDefaults}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#3F4491] hover:underline shrink-0"
        >
          <HiOutlineRefresh className="text-base" />
          Reset to defaults
        </button>
      </div>

      <label className="flex items-center gap-3 cursor-pointer rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
        <input
          type="checkbox"
          checked={value.print_available}
          onChange={(e) => patch({ print_available: e.target.checked })}
          className="h-4 w-4 rounded text-purple-600 focus:ring-purple-500"
        />
        <span className="text-sm font-medium text-primary dark:text-secondary">
          Offer print copies for this artwork
        </span>
      </label>

      {value.print_available && (
        <>
          <div>
            <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
              Customer message
            </label>
            <textarea
              value={value.print_disclaimer}
              onChange={(e) => patch({ print_disclaimer: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white text-sm"
              placeholder="Explain that this is a print copy, not the original."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                Framed add-on (RWF)
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={value.print_framed_extra_rwf}
                onChange={(e) =>
                  patch({ print_framed_extra_rwf: Number(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                Canvas add-on (RWF)
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={value.print_canvas_extra_rwf}
                onChange={(e) =>
                  patch({ print_canvas_extra_rwf: Number(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-primary dark:text-secondary">
                Print sizes &amp; prices (RWF)
              </label>
              <button
                type="button"
                onClick={addSize}
                className="inline-flex items-center gap-1 text-sm font-medium text-purple-700 hover:text-purple-900"
              >
                <HiOutlinePlus />
                Add size
              </button>
            </div>

            <div className="space-y-2">
              {value.print_sizes.map((size, index) => (
                <div
                  key={`${size.id}-${index}`}
                  className="grid grid-cols-12 gap-2 items-center rounded-lg border border-gray-200 dark:border-gray-600 p-3 bg-gray-50 dark:bg-gray-800/50"
                >
                  <div className="col-span-12 sm:col-span-4">
                    <input
                      type="text"
                      value={size.label}
                      onChange={(e) => updateSize(index, { label: e.target.value })}
                      placeholder="Label"
                      className="w-full px-2 py-1.5 text-sm border rounded-lg dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div className="col-span-5 sm:col-span-3">
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={size.price_rwf}
                      onChange={(e) => {
                        const price_rwf = Number(e.target.value) || 0;
                        updateSize(index, { price_rwf });
                      }}
                      placeholder="RWF"
                      className="w-full px-2 py-1.5 text-sm border rounded-lg dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div className="col-span-5 sm:col-span-3 flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={size.enabled}
                      onChange={(e) => updateSize(index, { enabled: e.target.checked })}
                      className="h-4 w-4"
                    />
                    <span className="text-xs text-gray-600 dark:text-gray-300">Show to customers</span>
                  </div>
                  <div className="col-span-2 sm:col-span-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeSize(index)}
                      disabled={value.print_sizes.length <= 1}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-30"
                      title="Remove size"
                    >
                      <HiTrash />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Example: Standard {formatFrw(value.print_sizes[0]?.price_rwf || 0)} + framed{' '}
              {formatFrw(value.print_framed_extra_rwf)} ={' '}
              {formatFrw((value.print_sizes[0]?.price_rwf || 0) + value.print_framed_extra_rwf)}
            </p>
          </div>
        </>
      )}
    </div>
  );
};

export default GalleryPrintSettings;
