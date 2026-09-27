import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import Button from '../components/Button';
import { useAuth } from '../contexts/AuthContext';
import { useApp } from '../contexts/AppContext';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { apiFetch, authHeaders } from '../utils/apiClient';
import { profileImageUrl } from '../config/api';
import { colors } from '../theme/colors';
import {
  customOrderStatusBadge,
  formatCustomOrderAmount,
  getCustomOrderDisplayStatus,
  isCustomOrderPaymentDue,
  parseCustomOrderImages,
} from '../utils/customOrderPayment';
import { showAlert } from '../contexts/AlertContext';

function CustomOrderCard({ order, currency, convertFromRwf, onPay }) {
  const status = getCustomOrderDisplayStatus(order);
  const badge = customOrderStatusBadge(status);
  const images = parseCustomOrderImages(order);
  const due = isCustomOrderPaymentDue(order);
  const amount = formatCustomOrderAmount(order, convertFromRwf, currency);

  return (
    <View className="mb-3 rounded-2xl border border-gray-200 bg-white p-4">
      <View className="mb-2 flex-row items-start justify-between">
        <View className="mr-2 flex-1">
          <Text className="text-sm font-bold text-navyDeep">Custom Order #{order.id}</Text>
          <Text className="mt-0.5 text-xs text-muted">
            {order.created_at ? new Date(order.created_at).toLocaleString() : '—'}
          </Text>
        </View>
        <View className={`rounded-full px-3 py-1 ${badge.bg}`}>
          <Text className={`text-[10px] font-bold uppercase ${badge.text}`}>
            {String(status).replace(/_/g, ' ')}
          </Text>
        </View>
      </View>

      {order.idea ? (
        <Text className="mb-2 text-xs leading-5 text-gray-600" numberOfLines={3}>
          {order.idea}
        </Text>
      ) : null}

      <Text className="mb-2 text-xs text-[#333B8A]">
        {order.shoe_option === 'own' ? 'Own shoes' : 'GUZE shoes'}
        {images.length ? ` · ${images.length} image${images.length === 1 ? '' : 's'}` : ''}
      </Text>

      {Number(order.quoted_price) > 0 ? (
        <View className="mt-1 rounded-xl border border-[#FFA500]/30 bg-[#FEF7DD] p-3">
          <Text className="text-sm font-bold text-[#333B8A]">Amount: {amount}</Text>
          {order.payment_status === 'paid' ? (
            <View className="mt-1">
              <Text className="text-xs font-semibold text-green-700">Payment successful</Text>
              <Text className="text-xs text-green-600">PDF receipt sent to your email</Text>
            </View>
          ) : due ? (
            <Pressable
              onPress={() => onPay(order)}
              className="mt-2 items-center rounded-full bg-[#FFA500] py-2.5"
            >
              <Text className="text-sm font-bold text-white">Pay now</Text>
            </Pressable>
          ) : (
            <Text className="mt-1 text-xs text-muted">Awaiting quote / payment</Text>
          )}
        </View>
      ) : (
        <Text className="text-xs text-muted">Not quoted yet</Text>
      )}
    </View>
  );
}

export default function ProfileScreen({ navigation }) {
  const { user, isAuthenticated, logout, token } = useAuth();
  const { t, currency, convertFromRwf } = useApp();
  const { count } = useCart();
  const { ids } = useWishlist();
  const [ordersCount, setOrdersCount] = useState(0);
  const [tab, setTab] = useState('overview');
  const [customOrders, setCustomOrders] = useState([]);
  const [customLoading, setCustomLoading] = useState(false);
  const [customError, setCustomError] = useState('');

  const loadOrders = useCallback(async () => {
    if (!token) return;
    try {
      const { response, data } = await apiFetch('/orders/user/orders', {
        headers: authHeaders(token),
      });
      if (response.ok) {
        const list = Array.isArray(data) ? data : data?.orders || [];
        setOrdersCount(list.length);
      }
    } catch {
      /* ignore */
    }
  }, [token]);

  const loadCustomOrders = useCallback(async () => {
    if (!token) return;
    setCustomLoading(true);
    setCustomError('');
    try {
      const { response, data } = await apiFetch('/custom-orders', {
        headers: authHeaders(token),
      });
      if (!response.ok) {
        throw new Error(data?.error || data?.message || 'Failed to load custom orders');
      }
      const list = Array.isArray(data) ? data : data?.orders || data?.items || [];
      setCustomOrders(list);
    } catch (e) {
      setCustomError(e.message || 'Failed to load custom orders');
      setCustomOrders([]);
    } finally {
      setCustomLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (tab === 'custom') loadCustomOrders();
  }, [tab, loadCustomOrders]);

  if (!isAuthenticated) {
    return (
      <Screen showTabs>
        <View className="flex-1 items-center justify-center px-8">
          <Text className="mb-6 text-center text-lg text-navyDeep">{t('welcome')}</Text>
          <Button title={t('login')} className="mb-3 w-full" onPress={() => navigation.navigate('Login')} />
          <Button
            title={t('register')}
            variant="outline"
            className="w-full"
            onPress={() => navigation.navigate('Register')}
          />
        </View>
      </Screen>
    );
  }

  const avatar = user?.profile_image ? profileImageUrl(user.profile_image) : null;
  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString()
    : '';

  return (
    <Screen showTabs>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <View className="mb-4 items-center rounded-3xl border border-[#333B8A]/10 bg-white p-5 shadow-sm">
          {avatar ? (
            <Image
              source={{ uri: avatar }}
              style={{ width: 96, height: 96, borderRadius: 48 }}
              contentFit="cover"
            />
          ) : (
            <View className="h-24 w-24 items-center justify-center rounded-full bg-navyDeep">
              <Ionicons name="person" size={40} color="#fff" />
            </View>
          )}
          <Text className="mt-3 text-xl font-bold text-navyDeep">
            {user?.name || user?.Name || 'Guest'}
          </Text>
          <Text className="mt-1 text-muted">{user?.email || user?.Email}</Text>
          {memberSince ? (
            <Text className="mt-1 text-xs text-muted">Member since {memberSince}</Text>
          ) : null}

          <Pressable
            onPress={() => navigation.navigate('ChangePassword')}
            className="mt-4 w-full flex-row items-center justify-center rounded-xl border border-storeOrange py-3"
          >
            <Ionicons name="create-outline" size={18} color={colors.storeOrange} />
            <Text className="ml-2 font-semibold text-storeOrange">Edit Profile</Text>
          </Pressable>
          <Pressable
            onPress={() =>
              showAlert(t('logout'), 'Are you sure?', [
                { text: t('cancel'), style: 'cancel' },
                {
                  text: t('logout'),
                  style: 'destructive',
                  onPress: async () => {
                    await logout();
                    navigation.replace('MainTabs');
                  },
                },
              ])
            }
            className="mt-3 w-full flex-row items-center justify-center rounded-xl bg-storeOrange py-3.5"
          >
            <Ionicons name="log-out-outline" size={18} color="#fff" />
            <Text className="ml-2 font-bold text-white">Logout</Text>
          </Pressable>
        </View>

        <View className="mb-4 flex-row justify-around rounded-2xl bg-white px-2 py-3">
          {[
            { key: 'notifications', label: 'Alerts', icon: 'notifications-outline', route: 'Notifications' },
            { key: 'addresses', label: 'Addresses', icon: 'location-outline', route: 'Addresses' },
            { key: 'security', label: 'Security', icon: 'lock-closed-outline', route: 'ChangePassword' },
            { key: 'history', label: 'History', icon: 'time-outline', route: 'LoginHistory' },
          ].map((l) => (
            <Pressable
              key={l.key}
              onPress={() => navigation.navigate(l.route)}
              className="items-center px-1"
            >
              <Ionicons name={l.icon} size={20} color={colors.navyDeep} />
              <Text className="mt-1 text-center text-[11px] font-semibold text-navyDeep">{l.label}</Text>
            </Pressable>
          ))}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-3"
          contentContainerStyle={{
            borderBottomWidth: 1,
            borderBottomColor: '#E8DFC8',
            paddingBottom: 0,
          }}
        >
          {[
            { id: 'overview', label: 'Overview', icon: 'phone-portrait-outline' },
            { id: 'orders', label: 'Orders', icon: 'briefcase-outline' },
            { id: 'custom', label: 'Custom Orders', icon: 'clipboard-outline' },
            { id: 'history', label: 'Login History', icon: 'time-outline' },
          ].map((item) => (
            <Pressable
              key={item.id}
              onPress={() => {
                setTab(item.id);
                if (item.id === 'orders') navigation.navigate('Orders');
                if (item.id === 'history') navigation.navigate('LoginHistory');
              }}
              className="mr-5 flex-row items-center pb-2"
            >
              <Ionicons
                name={item.icon}
                size={16}
                color={tab === item.id ? colors.navy : colors.muted}
              />
              <Text
                className={`ml-1 text-sm ${
                  tab === item.id ? 'font-bold text-navy' : 'text-muted'
                }`}
              >
                {item.label}
              </Text>
              {tab === item.id ? (
                <View className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2c2c6c]" />
              ) : null}
            </Pressable>
          ))}
        </ScrollView>

        {tab === 'custom' ? (
          <View className="rounded-3xl border border-[#333B8A]/10 bg-white p-4">
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-lg font-bold text-navyDeep">My Custom Orders</Text>
              <Pressable
                onPress={loadCustomOrders}
                className="rounded-lg bg-blue-500 px-3 py-1.5"
              >
                <Text className="text-sm font-semibold text-white">Refresh</Text>
              </Pressable>
            </View>

            {customError ? (
              <View className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2">
                <Text className="text-sm text-red-700">{customError}</Text>
              </View>
            ) : null}

            {customLoading ? (
              <View className="items-center py-10">
                <ActivityIndicator size="large" color={colors.navyDeep} />
                <Text className="mt-3 text-sm text-muted">Loading your custom orders...</Text>
              </View>
            ) : customOrders.length === 0 ? (
              <View className="items-center py-10">
                <Ionicons name="cube-outline" size={48} color="#D1D5DB" />
                <Text className="mt-3 text-base font-medium text-gray-500">
                  No custom orders yet
                </Text>
                <Text className="mt-1 px-4 text-center text-sm text-gray-400">
                  When you create a custom order, you&apos;ll see its status and details here.
                </Text>
                <Pressable
                  onPress={() => navigation.navigate('CustomOrder')}
                  className="mt-5 rounded-full bg-[#FFA500] px-5 py-2.5"
                >
                  <Text className="font-bold text-white">Create custom order</Text>
                </Pressable>
              </View>
            ) : (
              <View>
                {customOrders.map((order) => (
                  <CustomOrderCard
                    key={order.id}
                    order={order}
                    currency={currency}
                    convertFromRwf={convertFromRwf}
                    onPay={(o) => navigation.navigate('CustomOrderPay', { order: o })}
                  />
                ))}
                <Pressable
                  onPress={() => navigation.navigate('CustomOrder')}
                  className="mt-2 items-center rounded-full border-2 border-navyDeep py-3"
                >
                  <Text className="font-semibold text-navyDeep">Create another custom order</Text>
                </Pressable>
              </View>
            )}
          </View>
        ) : (
          <View className="rounded-3xl border border-[#333B8A]/10 bg-white p-4">
            <Text className="mb-3 text-lg font-bold text-navyDeep">Account Overview</Text>
            {[
              { label: 'Orders', value: ordersCount, icon: 'card', color: '#16A34A', route: 'Orders' },
              { label: 'Cart', value: count, icon: 'cube', color: '#2563EB', route: 'Cart' },
              {
                label: 'Wishlist',
                value: ids.length,
                icon: 'heart',
                color: '#DC2626',
                route: 'Wishlist',
              },
            ].map((row) => (
              <Pressable
                key={row.label}
                onPress={() => navigation.navigate(row.route)}
                className="mb-2 flex-row items-center rounded-2xl bg-creamSoft px-4 py-4"
              >
                <Ionicons name={row.icon} size={22} color={row.color} />
                <Text className="ml-3 flex-1 font-semibold text-navyDeep">{row.label}</Text>
                <Text className="mr-2 text-lg font-bold text-navyDeep">{row.value}</Text>
                <Ionicons name="chevron-down" size={16} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
