import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Screen from '../components/Screen';
import Button from '../components/Button';
import { EmptyState, ScreenLoader } from '../components/States';
import { apiFetch } from '../utils/apiClient';
import { productImageUrl } from '../config/api';
import { formatMoney, productPrice } from '../utils/format';
import { useWishlist } from '../contexts/WishlistContext';
import { useApp } from '../contexts/AppContext';
import { useCart } from '../contexts/CartContext';
import { useSuccess } from '../contexts/SuccessContext';
import { showAlert } from '../contexts/AlertContext';

export default function WishlistScreen({ navigation }) {
  const { t, currency, convertFromRwf } = useApp();
  const { ids, loading: wishLoading, toggle } = useWishlist();
  const { addItem } = useCart();
  const { showAddedToCart, showRemovedFromWishlist } = useSuccess();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('wishlist');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (!ids.length) {
        setProducts([]);
        return;
      }
      const { response, data } = await apiFetch('/products');
      const all = response.ok ? (Array.isArray(data) ? data : data?.products || []) : [];
      setProducts(all.filter((p) => ids.includes(p.id)));
    } finally {
      setLoading(false);
    }
  }, [ids]);

  useEffect(() => {
    load();
  }, [load]);

  if ((loading || wishLoading) && !products.length && ids.length) {
    return (
      <Screen showTabs>
        <ScreenLoader />
      </Screen>
    );
  }

  return (
    <Screen showTabs>
      <View className="flex-row gap-2 px-4 pb-2 pt-3">
        {[
          { id: 'cart', label: 'Cart', route: 'Cart' },
          { id: 'wishlist', label: 'Wishlist' },
          { id: 'reviews', label: 'Reviews', route: 'Profile' },
        ].map((p) => (
          <Pressable
            key={p.id}
            onPress={() => {
              setTab(p.id);
              if (p.route) navigation.navigate(p.route);
            }}
            className={`rounded-full px-4 py-2 ${
              tab === p.id ? 'bg-navyDeep' : 'border border-[#333B8A]/20 bg-white'
            }`}
          >
            <Text className={`font-semibold ${tab === p.id ? 'text-white' : 'text-navyDeep'}`}>
              {p.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text className="px-4 pb-2 text-2xl font-bold text-navyDeep">My Wishlist</Text>

      {!products.length ? (
        <EmptyState
          title={t('emptyWishlist')}
          actionLabel={t('continueShopping')}
          onAction={() => navigation.navigate('MainTabs', { screen: 'StoreTab' })}
        />
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          renderItem={({ item }) => (
            <View className="mb-4 overflow-hidden rounded-2xl border border-[#333B8A]/10 bg-white">
              <View className="relative">
                <Image
                  source={{ uri: productImageUrl(item.frontimage) }}
                  style={{ width: '100%', height: 220 }}
                  contentFit="contain"
                />
                <Pressable
                  onPress={async () => {
                    try {
                      await toggle(item.id);
                      showRemovedFromWishlist();
                    } catch (e) {
                      showAlert('Wishlist', e.message || 'Could not update wishlist');
                    }
                  }}
                  className="absolute right-3 top-3 rounded-full border border-[#333B8A]/20 bg-white px-3 py-1.5"
                >
                  <Text className="text-xs font-semibold text-navyDeep">Remove</Text>
                </Pressable>
              </View>
              <View className="p-4">
                <Text className="text-lg font-bold text-navyDeep">{item.title || item.name}</Text>
                {item.details ? (
                  <Text numberOfLines={2} className="mt-1 text-sm text-muted">
                    {item.details}
                  </Text>
                ) : null}
                <View className="mt-3 flex-row items-center justify-between">
                  <Text className="text-lg font-bold text-navyDeep">
                    {formatMoney(convertFromRwf(productPrice(item)), currency)}
                  </Text>
                  <Button
                    title="Buy Now"
                    className="!px-5 !py-2.5"
                    onPress={async () => {
                      try {
                        await addItem(item.id, 1);
                        showAddedToCart();
                        setTimeout(() => navigation.navigate('Cart'), 450);
                      } catch {
                        navigation.navigate('ProductDetail', { id: item.id, product: item });
                      }
                    }}
                  />
                </View>
              </View>
            </View>
          )}
        />
      )}
    </Screen>
  );
}
