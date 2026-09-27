import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import Screen from '../components/Screen';
import ProductCard from '../components/ProductCard';
import { ScreenLoader, ErrorState } from '../components/States';
import { apiFetch } from '../utils/apiClient';

/**
 * Store — full-width shoe cards + floating "Create my custom design" CTA
 * matching guze_project Store screenshots.
 */
export default function StoreScreen({ navigation }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { response, data } = await apiFetch('/products');
      if (!response.ok) throw new Error(data?.error || 'Failed to load products');
      setProducts(Array.isArray(data) ? data : data?.products || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = navigation.addListener('focus', load);
    return unsub;
  }, [navigation, load]);

  const shoes = useMemo(() => products, [products]);

  if (loading && !products.length) {
    return (
      <Screen>
        <ScreenLoader />
      </Screen>
    );
  }
  if (error && !products.length) {
    return (
      <Screen>
        <ErrorState message={error} onRetry={load} />
      </Screen>
    );
  }

  return (
    <Screen>
      <FlatList
        data={shoes}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 120 }}
        refreshing={loading}
        onRefresh={load}
        ListHeaderComponent={
          <Text className="mb-4 text-3xl font-bold text-black">Shoes</Text>
        }
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            onPress={() => navigation.navigate('ProductDetail', { id: item.id, product: item })}
          />
        )}
        ListEmptyComponent={
          <Text className="mt-10 text-center text-muted">No products found</Text>
        }
      />

      <View className="absolute bottom-4 left-0 right-0 items-center px-6" pointerEvents="box-none">
        <Pressable
          onPress={() => navigation.navigate('CustomOrder')}
          className="rounded-full bg-navy px-6 py-3.5 shadow-lg"
          style={{
            shadowColor: '#000',
            shadowOpacity: 0.18,
            shadowRadius: 10,
            elevation: 6,
            maxWidth: '92%',
          }}
        >
          <Text className="text-center text-sm font-semibold text-white">Create my custom design</Text>
        </Pressable>
      </View>
    </Screen>
  );
}
