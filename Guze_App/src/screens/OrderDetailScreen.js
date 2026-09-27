import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Screen from '../components/Screen';
import { ErrorState, ScreenLoader } from '../components/States';
import { apiFetch, authHeaders } from '../utils/apiClient';
import { formatMoney } from '../utils/format';
import { useAuth } from '../contexts/AuthContext';
import { useApp } from '../contexts/AppContext';

export default function OrderDetailScreen({ route }) {
  const { orderId } = route.params || {};
  const { token } = useAuth();
  const { t, currency } = useApp();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { response, data } = await apiFetch(`/orders/${orderId}`, {
        headers: authHeaders(token),
      });
      if (!response.ok) throw new Error(data?.error || 'Order not found');
      setOrder(data?.order || data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [orderId, token]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <ScreenLoader />;
  if (error || !order) return <ErrorState message={error} onRetry={load} />;

  const items = order.items || order.order_items || [];

  return (
    <Screen showTabs>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View className="mb-4 rounded-3xl bg-white p-4">
          <Text className="text-xl font-bold text-navyDeep">#{order.order_number || order.id}</Text>
          <Text className="mt-1 capitalize text-navy">{order.status || order.payment_status}</Text>
          <Text className="mt-3 text-2xl font-bold text-navy">
            {formatMoney(Number(order.total || 0), order.currency || currency)}
          </Text>
        </View>
        {items.map((item, idx) => (
          <View key={idx} className="mb-2 rounded-2xl bg-white px-4 py-3">
            <Text className="font-semibold text-navyDeep">{item.title || item.product_title || 'Item'}</Text>
            <Text className="text-muted">
              Qty {item.quantity} · {formatMoney(Number(item.price || 0), order.currency || currency)}
            </Text>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}
