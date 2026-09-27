import React, { useCallback, useEffect } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import Button from '../components/Button';
import { EmptyState, ScreenLoader } from '../components/States';
import { formatMoney, productPrice } from '../utils/format';
import { useApp } from '../contexts/AppContext';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme/colors';
import { showAlert } from '../contexts/AlertContext';

export default function CartScreen({ navigation }) {
  const { currency, convertFromRwf } = useApp();
  const { items, loading, updateQty, removeItem, refresh } = useCart();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const unsub = navigation.addListener('focus', () => {
      refresh();
    });
    return unsub;
  }, [navigation, refresh]);

  const unitPrice = useCallback((item) => convertFromRwf(productPrice(item)), [convertFromRwf]);

  const subtotal = items.reduce(
    (sum, item) => sum + unitPrice(item) * (item.quantity || 1),
    0
  );
  const itemCount = items.reduce((sum, item) => sum + (item.quantity || 1), 0);

  const checkout = () => {
    if (!items.length) return;
    if (!isAuthenticated) {
      showAlert('Login required', 'Please log in to checkout.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log in', onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }
    navigation.navigate('Checkout', { fromCart: true });
  };

  const openItem = (item) => {
    if (item.source === 'gallery') {
      navigation.navigate('ArtworkDetail', { id: item.productId, item: item.raw || item });
      return;
    }
    navigation.navigate('ProductDetail', { id: item.productId, product: item.raw || item });
  };

  if (loading && !items.length) {
    return (
      <Screen showTabs>
        <ScreenLoader />
      </Screen>
    );
  }

  return (
    <Screen showTabs>
      {!items.length ? (
        <EmptyState
          title="Your cart is empty"
          message="Looks like you haven't added any items to your cart yet."
          actionLabel="Continue shopping"
          onAction={() => navigation.navigate('MainTabs', { screen: 'StoreTab' })}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.productId)}
          refreshing={loading}
          onRefresh={refresh}
          contentContainerStyle={{ padding: 16, paddingBottom: 160 }}
          ListHeaderComponent={
            <View>
              <View className="mb-2 flex-row items-center justify-between">
                <Text className="text-2xl font-bold text-navyDeep">Shopping Cart</Text>
                <Text className="text-sm text-muted">
                  {itemCount} item{itemCount === 1 ? '' : 's'}
                </Text>
              </View>

              <View className="mb-4 rounded-2xl border border-[#333B8A]/10 bg-white p-4 shadow-sm">
                <Text className="mb-3 text-lg font-bold text-navyDeep">Order Summary</Text>
                <View className="mb-1 flex-row justify-between">
                  <Text className="text-muted">
                    Subtotal ({itemCount} item{itemCount === 1 ? '' : 's'})
                  </Text>
                  <Text className="text-navyDeep">{formatMoney(subtotal, currency)}</Text>
                </View>
                <View className="mb-2 flex-row justify-between">
                  <Text className="text-muted">Shipping</Text>
                  <Text className="font-semibold text-success">Free</Text>
                </View>
                <View className="my-2 h-px bg-border" />
                <View className="mb-4 flex-row justify-between">
                  <Text className="text-lg font-bold text-navyDeep">Total</Text>
                  <Text className="text-lg font-bold text-storeOrange">
                    {formatMoney(subtotal, currency)}
                  </Text>
                </View>
                <Button title="Proceed to Checkout" onPress={checkout} />
                <Button
                  title="Continue shopping"
                  variant="outline"
                  className="mt-2"
                  onPress={() => navigation.navigate('MainTabs', { screen: 'StoreTab' })}
                />
              </View>

              <Text className="mb-1 mt-2 text-lg font-bold text-navyDeep">Your Cart Items</Text>
              <Text className="mb-3 text-xs text-muted">
                Tap any item to view full product details.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const lineTotal = unitPrice(item) * (item.quantity || 1);
            return (
              <Pressable
                onPress={() => openItem(item)}
                className="mb-3 overflow-hidden rounded-2xl border border-[#333B8A]/10 bg-white"
              >
                <View className="flex-row p-3">
                  <Image
                    source={{ uri: item.imageUrl }}
                    style={{ width: 96, height: 96, borderRadius: 12 }}
                    contentFit="cover"
                  />
                  <View className="ml-3 flex-1">
                    <View className="flex-row items-start justify-between">
                      <Text
                        numberOfLines={2}
                        className="mr-2 flex-1 text-base font-bold text-navyDeep"
                      >
                        {item.title || item.name}
                      </Text>
                      <Pressable
                        onPress={(e) => {
                          e?.stopPropagation?.();
                          removeItem(item.productId);
                        }}
                        hitSlop={8}
                        className="p-1"
                      >
                        <Ionicons name="trash-outline" size={20} color={colors.muted} />
                      </Pressable>
                    </View>

                    {item.description ? (
                      <Text numberOfLines={2} className="mt-1 text-xs text-muted">
                        {item.description}
                      </Text>
                    ) : null}

                    <View className="mt-2 flex-row flex-wrap gap-2">
                      {item.material ? (
                        <View className="rounded-lg bg-creamSoft px-2 py-1.5">
                          <Text className="text-[10px] uppercase text-muted">Material</Text>
                          <Text numberOfLines={1} className="text-xs font-semibold text-navyDeep">
                            {item.material}
                          </Text>
                        </View>
                      ) : null}
                      {item.size ? (
                        <View className="rounded-lg bg-creamSoft px-2 py-1.5">
                          <Text className="text-[10px] uppercase text-muted">Size</Text>
                          <Text className="text-xs font-semibold text-navyDeep">{item.size}</Text>
                        </View>
                      ) : null}
                      <View className="rounded-lg bg-creamSoft px-2 py-1.5">
                        <Text className="text-[10px] uppercase text-muted">Washable</Text>
                        <Text className="text-xs font-semibold text-navyDeep">{item.washable}</Text>
                      </View>
                      <View className="rounded-lg bg-creamSoft px-2 py-1.5">
                        <Text className="text-[10px] uppercase text-muted">Price</Text>
                        <Text className="text-xs font-semibold text-navyDeep">
                          {formatMoney(unitPrice(item), currency)}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View className="flex-row items-center justify-between border-t border-border px-3 py-3">
                  <View className="flex-row items-center rounded-xl bg-creamSoft px-1 py-1">
                    <Pressable
                      onPress={(e) => {
                        e?.stopPropagation?.();
                        updateQty(item.productId, Math.max(0, (item.quantity || 1) - 1));
                      }}
                      className="p-2"
                    >
                      <Ionicons name="remove" size={18} color={colors.navy} />
                    </Pressable>
                    <Text className="mx-3 min-w-[20px] text-center font-bold text-navyDeep">
                      {item.quantity || 1}
                    </Text>
                    <Pressable
                      onPress={(e) => {
                        e?.stopPropagation?.();
                        updateQty(item.productId, (item.quantity || 1) + 1);
                      }}
                      className="p-2"
                    >
                      <Ionicons name="add" size={18} color={colors.navy} />
                    </Pressable>
                  </View>
                  <View className="items-end">
                    <Text className="text-xs text-muted">Total</Text>
                    <Text className="text-lg font-bold text-storeOrange">
                      {formatMoney(lineTotal, currency)}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </Screen>
  );
}
