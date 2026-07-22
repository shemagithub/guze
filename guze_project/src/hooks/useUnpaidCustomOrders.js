import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '~contexts/AuthContext';
import { API_BASE_URL } from '~config/api';
import { isCustomOrderPaymentDue } from '~utils/customOrderPayment';

export default function useUnpaidCustomOrders() {
  const { token, loading: authLoading } = useAuth();
  const [unpaidOrders, setUnpaidOrders] = useState([]);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!token) {
      setUnpaidOrders([]);
      return [];
    }

    setFetching(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE_URL}/custom-orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not load custom orders');
      }
      const data = await res.json();
      const orders = Array.isArray(data) ? data : [];
      const unpaid = orders.filter(isCustomOrderPaymentDue);
      setUnpaidOrders(unpaid);
      return unpaid;
    } catch (err) {
      setError(err.message || 'Could not load custom orders');
      setUnpaidOrders([]);
      return [];
    } finally {
      setFetching(false);
    }
  }, [token]);

  useEffect(() => {
    if (authLoading) return;
    refresh();
  }, [authLoading, refresh]);

  useEffect(() => {
    const onPaid = () => refresh();
    window.addEventListener('guze:custom-order-paid', onPaid);
    return () => window.removeEventListener('guze:custom-order-paid', onPaid);
  }, [refresh]);

  return { unpaidOrders, fetching, error, refresh };
}
