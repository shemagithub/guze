import { API_BASE_URL } from '../config/api';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

type Results = { users: any[]; products: any[]; orders: any[]; services: any[] };

const SearchResults = () => {
  const [params] = useSearchParams();
  const q = params.get('q') || '';
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Results>({ users: [], products: [], orders: [], services: [] });
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError('');
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_BASE_URL}/search?q=${encodeURIComponent(q)}`, {
          headers: token ? { 'Authorization': `Bearer ${token}` } : undefined,
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Search failed');
        setData(json.results || { users: [], products: [], orders: [], services: [] });
      } catch (e: any) {
        setError(e.message || 'Search failed');
      } finally {
        setLoading(false);
      }
    })();
  }, [q]);

  return (
    <div className="guze-page w-full min-w-0 py-4 sm:py-6">
      <h3 className="guze-page-title mb-4">Search results for &quot;{q}&quot;</h3>
      {loading && <div>Searching...</div>}
      {error && <div className="text-red-600">{error}</div>}
      {!loading && !error && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <h4 className="mb-2 font-semibold text-primary dark:text-secondary">Users</h4>
            <ul className="space-y-2">
              {data.users.map((u) => (
                <li key={`u-${u.id}`} className="text-sm">
                  <Link to={`/users/${u.id}/view`} className="text-primary hover:underline dark:text-secondary">
                    {u.name} <span className="text-xs text-gray-500">({u.email})</span>
                  </Link>
                </li>
              ))}
              {data.users.length === 0 && <li className="text-xs text-gray-500">No users</li>}
            </ul>
          </div>
          <div>
            <h4 className="mb-2 font-semibold text-primary dark:text-secondary">Products</h4>
            <ul className="space-y-2">
              {data.products.map((p) => (
                <li key={`p-${p.id}`} className="text-sm">
                  <Link to={`/products/${p.id}`} className="text-primary hover:underline dark:text-secondary">
                    {p.name}
                  </Link>
                </li>
              ))}
              {data.products.length === 0 && <li className="text-xs text-gray-500">No products</li>}
            </ul>
          </div>
          <div>
            <h4 className="mb-2 font-semibold text-primary dark:text-secondary">Orders</h4>
            <ul className="space-y-2">
              {data.orders.map((o) => (
                <li key={`o-${o.id}`} className="text-sm">
                  <Link to="/orders" className="text-primary hover:underline dark:text-secondary">
                    #{o.order_number} - {o.status}
                  </Link>
                </li>
              ))}
              {data.orders.length === 0 && <li className="text-xs text-gray-500">No orders</li>}
            </ul>
          </div>
          <div>
            <h4 className="mb-2 font-semibold text-primary dark:text-secondary">Services</h4>
            <ul className="space-y-2">
              {data.services.map((s) => (
                <li key={`s-${s.id}`} className="text-sm">
                  <Link to="/services" className="text-primary hover:underline dark:text-secondary">
                    {s.title}
                  </Link>
                </li>
              ))}
              {data.services.length === 0 && <li className="text-xs text-gray-500">No services</li>}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchResults;
