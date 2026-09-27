import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import Screen from '../components/Screen';
import { EmptyState, ErrorState, ScreenLoader } from '../components/States';
import { apiFetch, authHeaders } from '../utils/apiClient';
import { formatMoney } from '../utils/format';
import { useAuth } from '../contexts/AuthContext';
import { useApp } from '../contexts/AppContext';

export default function OrdersScreen({ navigation }) {
  const { token } = useAuth();
  const { t, currency } = useApp();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { response, data } = await apiFetch('/orders/user/orders', {
        headers: authHeaders(token),
      });
      if (!response.ok) throw new Error(data?.error || 'Failed to load orders');
      setOrders(Array.isArray(data) ? data : data?.orders || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const unsub = navigation.addListener('focus', load);
    return unsub;
  }, [navigation, load]);

  if (loading && !orders.length) return <ScreenLoader />;
  if (error && !orders.length) return <ErrorState message={error} onRetry={load} />;

  return (
    <Screen showTabs>
      {!orders.length ? (
        <EmptyState title="No orders yet" actionLabel={t('continueShopping')} onAction={() => navigation.navigate('StoreTab')} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16 }}
          refreshing={loading}
          onRefresh={load}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => navigation.navigate('OrderDetail', { orderId: item.id })}
              className="mb-3 rounded-3xl bg-white p-4"
            >
              <View className="flex-row justify-between">
                <Text className="font-bold text-navyDeep">#{item.order_number || item.id}</Text>
                <Text className="capitalize text-navy">{item.status || item.payment_status || 'pending'}</Text>
              </View>
              <Text className="mt-2 text-lg font-bold text-navy">
                {formatMoney(Number(item.total || item.amount || 0), item.currency || currency)}
              </Text>
              <Text className="mt-1 text-xs text-muted">
                {item.created_at ? new Date(item.created_at).toLocaleString() : ''}
              </Text>
            </Pressable>
          )}
        />
      )}
    </Screen>
  );
}
