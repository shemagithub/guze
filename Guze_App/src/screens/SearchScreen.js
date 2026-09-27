import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Screen from '../components/Screen';
import { apiFetch } from '../utils/apiClient';
import { galleryImageUrl, productImageUrl } from '../config/api';
import { formatMoney, productPrice } from '../utils/format';
import { useApp } from '../contexts/AppContext';
import { colors } from '../theme/colors';

function formatFrw(amount) {
  const n = Number(amount) || 0;
  return `${Math.round(n).toLocaleString('en-US')}FRW`;
}

function formatResults(products = [], galleryItems = []) {
  return {
    products: products.map((item) => ({
      id: item.id,
      type: 'product',
      title: item.title || item.name || 'Product',
      description: item.description || item.details || '',
      price: item.price,
      discount_price: item.discount_price,
      image: productImageUrl(item.frontimage),
      category: 'Store',
      raw: item,
    })),
    gallery: galleryItems.map((item) => ({
      id: item.id,
      type: 'gallery',
      title: item.title || item.name || 'Artwork',
      description: item.description || item.medium_description || '',
      price: item.price,
      image: galleryImageUrl(item.frontimage || item.image1),
      category: 'Art Gallery',
      raw: item,
    })),
  };
}

function ResultRow({ result, priceLabel, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center border-b border-gray-100 px-4 py-3 active:bg-gray-50"
    >
      {result.image ? (
        <Image
          source={{ uri: result.image }}
          style={{ width: 48, height: 48, borderRadius: 8 }}
          contentFit="cover"
        />
      ) : (
        <View className="h-12 w-12 items-center justify-center rounded-lg bg-gray-200">
          <Ionicons
            name={result.type === 'product' ? 'cube-outline' : 'color-palette-outline'}
            size={20}
            color="#9CA3AF"
          />
        </View>
      )}

      <View className="ml-3 min-w-0 flex-1">
        <Text className="font-semibold text-[#2c2c6c]" numberOfLines={1}>
          {result.title}
        </Text>
        {result.description ? (
          <Text className="mt-0.5 text-sm text-gray-600" numberOfLines={1}>
            {result.description}
          </Text>
        ) : null}
        <View className="mt-1.5 flex-row flex-wrap items-center gap-2">
          <View className="rounded bg-[#2c2c6c]/10 px-2 py-1">
            <Text className="text-[11px] font-semibold text-[#2c2c6c]">{result.category}</Text>
          </View>
          {priceLabel ? (
            <Text className="text-sm font-bold text-[#16A34A]">{priceLabel}</Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

/**
 * Search screen — website navbar search UI:
 * pill input + X close, All / Store / Gallery tabs, result rows, footer hint.
 */
export default function SearchScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { currency, convertFromRwf } = useApp();
  const inputRef = useRef(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ products: [], gallery: [] });
  const [tab, setTab] = useState('all');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const priceLabelFor = useCallback(
    (result) => {
      if (result.price == null || result.price === '') return null;
      const rwf =
        result.type === 'product'
          ? productPrice(result.raw || result)
          : Number(result.price) || 0;
      if (currency === 'RWF') return formatFrw(rwf);
      return formatMoney(convertFromRwf(rwf), currency);
    },
    [currency, convertFromRwf]
  );

  const performSearch = useCallback(async (q) => {
    const trimmed = String(q || '').trim();
    if (!trimmed) {
      setResults({ products: [], gallery: [] });
      setSearched(false);
      setLoading(false);
      return;
    }

    setLoading(true);
    setSearched(true);
    try {
      let products = [];
      let galleryItems = [];

      const [pRes, gRes] = await Promise.all([
        apiFetch(`/products/search?q=${encodeURIComponent(trimmed)}`),
        apiFetch(`/gallery/search?q=${encodeURIComponent(trimmed)}`),
      ]);

      if (pRes.response.ok) {
        products = Array.isArray(pRes.data) ? pRes.data : pRes.data?.products || [];
      } else {
        const all = await apiFetch('/products');
        const list = all.response.ok
          ? Array.isArray(all.data)
            ? all.data
            : all.data?.products || []
          : [];
        const qLower = trimmed.toLowerCase();
        products = list.filter((item) =>
          `${item.title || ''} ${item.name || ''} ${item.details || ''} ${item.description || ''}`
            .toLowerCase()
            .includes(qLower)
        );
      }

      if (gRes.response.ok) {
        galleryItems = Array.isArray(gRes.data)
          ? gRes.data
          : gRes.data?.items || gRes.data?.gallery || [];
      } else {
        const all = await apiFetch('/gallery');
        const list = all.response.ok
          ? Array.isArray(all.data)
            ? all.data
            : all.data?.items || all.data?.gallery || []
          : [];
        const qLower = trimmed.toLowerCase();
        galleryItems = list.filter((item) =>
          `${item.title || ''} ${item.name || ''} ${item.description || ''} ${item.artist || ''}`
            .toLowerCase()
            .includes(qLower)
        );
      }

      setResults(formatResults(products, galleryItems));
    } catch {
      setResults({ products: [], gallery: [] });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => performSearch(query), 300);
    return () => clearTimeout(t);
  }, [query, performSearch]);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus?.(), 250);
    return () => clearTimeout(t);
  }, []);

  const filtered = useMemo(() => {
    if (tab === 'products') return results.products || [];
    if (tab === 'gallery') return results.gallery || [];
    return [...(results.products || []), ...(results.gallery || [])];
  }, [results, tab]);

  const allCount = (results.products?.length || 0) + (results.gallery?.length || 0);
  const showPanel = searched || query.trim().length > 0;

  const clearOrClose = () => {
    if (query) {
      setQuery('');
      setResults({ products: [], gallery: [] });
      setSearched(false);
      inputRef.current?.focus?.();
      return;
    }
    navigation.goBack();
  };

  const openResult = (result) => {
    if (result.type === 'product') {
      navigation.navigate('ProductDetail', { id: result.id, product: result.raw });
    } else {
      navigation.navigate('ArtworkDetail', { id: result.id, item: result.raw });
    }
  };

  const footerHint =
    tab === 'products'
      ? 'Click on any result to view in Store'
      : tab === 'gallery'
        ? 'Click on any result to view in Gallery'
        : 'Click on any result to view in Store or Gallery';

  return (
    <Screen hideHeader showTabs={false} showChat={false}>
      <View style={{ paddingTop: Math.max(insets.top, 8) }} className="flex-1 bg-cream">
        {/* Pill search + close — matches website expanded search */}
        <View className="flex-row items-center gap-3 px-4 pb-2 pt-1">
          <View className="h-11 flex-1 flex-row items-center rounded-full border border-gray-300 bg-white px-4">
            <TextInput
              ref={inputRef}
              value={query}
              onChangeText={setQuery}
              placeholder="Search products and artworks..."
              placeholderTextColor="#9CA3AF"
              returnKeyType="search"
              className="flex-1 py-2 text-base text-gray-700"
              autoCorrect={false}
              autoCapitalize="none"
            />
            {loading ? <ActivityIndicator size="small" color={colors.navyDeep} /> : null}
          </View>
          <Pressable
            onPress={clearOrClose}
            hitSlop={10}
            className="h-10 w-10 items-center justify-center rounded-full"
            accessibilityLabel={query ? 'Clear search' : 'Close search'}
          >
            <Ionicons name="close" size={22} color="#6B7280" />
          </Pressable>
        </View>

        {showPanel ? (
          <View
            className="mx-4 mt-2 flex-1 overflow-hidden rounded-2xl border border-gray-200 bg-white"
            style={{
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.1,
              shadowRadius: 16,
              elevation: 6,
              marginBottom: Math.max(insets.bottom, 12),
            }}
          >
            <View className="flex-row border-b border-gray-200">
              {[
                { id: 'all', label: `All (${allCount})` },
                { id: 'products', label: `Store (${results.products?.length || 0})` },
                { id: 'gallery', label: `Gallery (${results.gallery?.length || 0})` },
              ].map((item) => {
                const active = tab === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setTab(item.id)}
                    className={`flex-1 items-center border-b-2 py-3 ${
                      active ? 'border-[#2c2c6c]' : 'border-transparent'
                    }`}
                  >
                    <Text
                      className={`text-sm font-medium ${
                        active ? 'text-[#2c2c6c]' : 'text-gray-500'
                      }`}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {loading && !filtered.length ? (
              <View className="items-center justify-center py-12">
                <ActivityIndicator size="large" color={colors.navyDeep} />
                <Text className="mt-3 text-sm text-gray-500">Searching...</Text>
              </View>
            ) : (
              <FlatList
                data={filtered}
                keyExtractor={(item) => `${item.type}-${item.id}`}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ flexGrow: 1 }}
                renderItem={({ item }) => (
                  <ResultRow
                    result={item}
                    priceLabel={priceLabelFor(item)}
                    onPress={() => openResult(item)}
                  />
                )}
                ListEmptyComponent={
                  <View className="items-center px-6 py-12">
                    <Text className="text-center text-gray-500">
                      {query.trim()
                        ? `No results found for "${query.trim()}"`
                        : 'Start typing to search'}
                    </Text>
                    {query.trim() ? (
                      <Text className="mt-1 text-center text-sm text-gray-400">
                        Try different keywords
                      </Text>
                    ) : null}
                  </View>
                }
                ListFooterComponent={
                  filtered.length ? (
                    <View className="border-t border-gray-200 bg-gray-50 px-4 py-3">
                      <Text className="text-center text-xs text-gray-500">{footerHint}</Text>
                    </View>
                  ) : null
                }
              />
            )}
          </View>
        ) : (
          <View className="flex-1 items-center justify-center px-8">
            <Ionicons name="search-outline" size={40} color="#D1D5DB" />
            <Text className="mt-3 text-center text-base text-gray-500">
              Search products and artworks
            </Text>
          </View>
        )}
      </View>
    </Screen>
  );
}
