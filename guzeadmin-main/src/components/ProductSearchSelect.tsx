import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { HiOutlineMagnifyingGlass, HiOutlineXMark } from 'react-icons/hi2';
import { productAPI, type Product } from '../utils/api';
import { mediaUrl } from '../config/api';

type Props = {
  value: Product | null;
  onChange: (product: Product | null) => void;
  placeholder?: string;
  disabled?: boolean;
};

const ProductSearchSelect = ({
  value,
  onChange,
  placeholder = 'Search products from catalog…',
  disabled = false,
}: Props) => {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const data = query.trim()
          ? await productAPI.searchProducts(query.trim())
          : await productAPI.getProducts();
        if (!cancelled) setProducts(Array.isArray(data) ? data : []);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Could not load products');
          setProducts([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const timer = window.setTimeout(load, query.trim() ? 250 : 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    const onDocClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 12);
    return products
      .filter((p) => p.title?.toLowerCase().includes(q))
      .slice(0, 12);
  }, [products, query]);

  const imageSrc = value?.frontimage
    ? mediaUrl(`/productImage/${value.frontimage}`)
    : undefined;

  return (
    <div ref={rootRef} className="relative w-full">
      {value ? (
        <div className="flex items-center gap-3 rounded-lg border border-primary/20 bg-white px-3 py-2">
          {imageSrc ? (
            <img src={imageSrc} alt="" className="h-10 w-10 rounded object-cover" />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded bg-secondary text-xs font-semibold text-primary">
              {value.title?.slice(0, 2).toUpperCase() || 'PR'}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-primary">{value.title}</p>
            <p className="text-xs text-primary/60">Product ID: {value.id}</p>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              onChange(null);
              setQuery('');
              setOpen(true);
            }}
            className="rounded p-1 text-primary/60 hover:bg-secondary hover:text-primary disabled:opacity-50"
            aria-label="Clear selected product"
          >
            <HiOutlineXMark className="h-5 w-5" />
          </button>
        </div>
      ) : (
        <>
          <div className="relative">
            <HiOutlineMagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary/40" />
            <input
              id={listId}
              type="text"
              value={query}
              disabled={disabled}
              placeholder={placeholder}
              onFocus={() => setOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
              className="h-10 w-full rounded border border-primary/30 bg-white pl-9 pr-3 text-sm text-primary outline-none focus:border-primary"
              autoComplete="off"
            />
          </div>

          {open && (
            <div className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-primary/15 bg-white shadow-lg">
              {loading && (
                <p className="px-3 py-2 text-sm text-primary/60">Loading products…</p>
              )}
              {!loading && error && (
                <p className="px-3 py-2 text-sm text-red-600">{error}</p>
              )}
              {!loading && !error && filtered.length === 0 && (
                <p className="px-3 py-2 text-sm text-primary/60">No products found.</p>
              )}
              {!loading &&
                filtered.map((product) => {
                  const thumb = product.frontimage
                    ? mediaUrl(`/productImage/${product.frontimage}`)
                    : undefined;
                  return (
                    <button
                      key={product.id}
                      type="button"
                      className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-secondary"
                      onClick={() => {
                        onChange(product);
                        setQuery('');
                        setOpen(false);
                      }}
                    >
                      {thumb ? (
                        <img src={thumb} alt="" className="h-9 w-9 rounded object-cover" />
                      ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded bg-secondary text-[10px] font-semibold text-primary">
                          {product.title?.slice(0, 2).toUpperCase() || 'PR'}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-primary">{product.title}</p>
                        <p className="text-xs text-primary/60">ID {product.id}</p>
                      </div>
                    </button>
                  );
                })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ProductSearchSelect;
