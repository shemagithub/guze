import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Screen from '../components/Screen';
import Button from '../components/Button';
import { ScreenLoader } from '../components/States';
import { apiFetch, authHeaders } from '../utils/apiClient';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';

function isPaidStatus(status) {
  const s = String(status || '').toLowerCase();
  return (
    s.includes('paid') ||
    s.includes('success') ||
    s.includes('complete') ||
    s.includes('confirmed') ||
    s === 'succeeded'
  );
}

export default function PaymentReturnScreen({ route, navigation }) {
  const { orderId, clearCart: shouldClear } = route.params || {};
  const { token } = useAuth();
  const { clearCart, refresh } = useCart();
  const [status, setStatus] = useState('checking');
  const [loading, setLoading] = useState(true);
  const clearedRef = useRef(false);

  const ensureCartCleared = useCallback(async () => {
    if (clearedRef.current) return;
    clearedRef.current = true;
    try {
      await clearCart();
    } catch {
      await refresh();
    }
  }, [clearCart, refresh]);

  const check = useCallback(async () => {
    setLoading(true);
    try {
      if (orderId) {
        await apiFetch(`/payments/xentripay/order/${orderId}/sync`, {
          method: 'POST',
          headers: authHeaders(token),
        }).catch(() => null);

        const { response, data } = await apiFetch(`/orders/${orderId}`, {
          headers: authHeaders(token),
        });

        if (response.ok) {
          const order = data?.order || data;
          const next =
            order.payment_status || order.status || order.paymentStatus || 'pending';
          setStatus(next);

          // Clear cart once order exists / payment succeeds (or when payment flow asked us to).
          if (shouldClear || isPaidStatus(next)) {
            await ensureCartCleared();
          }
        } else {
          setStatus('pending');
          if (shouldClear) await ensureCartCleared();
        }
      } else {
        setStatus('unknown');
        if (shouldClear) await ensureCartCleared();
      }
    } finally {
      setLoading(false);
    }
  }, [orderId, token, shouldClear, ensureCartCleared]);

  useEffect(() => {
    check();
  }, [check]);

  if (loading) {
    return (
      <Screen showTabs>
        <ScreenLoader />
      </Screen>
    );
  }

  const paid = isPaidStatus(status);
  const title = paid
    ? 'Payment successful'
    : status === 'pending' || status === 'checking'
      ? 'Payment pending'
      : `Payment ${status}`;

  return (
    <Screen showTabs>
      <View className="flex-1 px-5">
        <View className="mt-10 items-center">
          <Text className="text-2xl font-bold text-navyDeep">{title}</Text>
          <Text className="mt-3 text-center text-muted">
            Order #{orderId || '—'}
            {paid
              ? ' · Your cart has been cleared. You can review this anytime in My orders.'
              : ' · You can review this anytime in My orders.'}
          </Text>
          <Button
            title="Order details"
            className="mt-6 w-full"
            onPress={() => navigation.replace('OrderDetail', { orderId })}
          />
          <Button
            title="Continue shopping"
            variant="outline"
            className="mt-3 w-full"
            onPress={() => navigation.navigate('MainTabs', { screen: 'StoreTab' })}
          />
        </View>
      </View>
    </Screen>
  );
}
