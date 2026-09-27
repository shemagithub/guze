import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import Button from '../components/Button';
import ImageLightbox from '../components/ImageLightbox';
import { ScreenLoader, ErrorState } from '../components/States';
import { apiFetch } from '../utils/apiClient';
import { productImageUrl } from '../config/api';
import { formatMoney, productPrice } from '../utils/format';
import { useApp } from '../contexts/AppContext';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useSuccess } from '../contexts/SuccessContext';
import { colors } from '../theme/colors';
import { showAlert } from '../contexts/AlertContext';

export default function ProductDetailScreen({ route, navigation }) {
  const { id, product: initial } = route.params || {};
  const { t, currency, convertFromRwf } = useApp();
  const { addItem } = useCart();
  const { has, toggle } = useWishlist();
  const { showAddedToCart, showAddedToWishlist, showRemovedFromWishlist } = useSuccess();
  const [product, setProduct] = useState(initial || null);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const { response, data } = await apiFetch(`/products/${id}`);
      if (!response.ok) throw new Error(data?.error || 'Product not found');
      setProduct(data?.product || data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!initial) load();
  }, [initial, load]);

  if (loading) {
    return (
      <Screen showTabs>
        <ScreenLoader />
      </Screen>
    );
  }
  if (error || !product) {
    return (
      <Screen showTabs>
        <ErrorState message={error} onRetry={load} />
      </Screen>
    );
  }

  const imageKeys = [product.frontimage, product.image1, product.image2, product.image3, product.image4].filter(
    Boolean
  );
  const imageUris = imageKeys.map((k) => productImageUrl(k));
  const price = convertFromRwf(productPrice(product));
  const liked = has(product.id);

  return (
    <Screen showTabs>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140 }}>
        <Text className="mb-3 text-2xl font-bold text-black">Payment</Text>

        <View className="overflow-hidden rounded-3xl border border-[#333B8A]/10 bg-white shadow-sm">
          <Pressable onPress={() => setLightbox(true)} className="relative bg-peach">
            <Image
              source={{ uri: imageUris[imageIndex] || productImageUrl(product.frontimage) }}
              style={{ width: '100%', height: 280 }}
              contentFit="contain"
            />
            <View className="absolute right-3 top-3 flex-row items-center rounded-full bg-black/35 px-3 py-1.5">
              <Ionicons name="expand-outline" size={14} color="#fff" />
              <Text className="ml-1 text-xs text-white">Tap to enlarge</Text>
            </View>
            <Pressable
              onPress={async (e) => {
                e?.stopPropagation?.();
                try {
                  const wasLiked = liked;
                  await toggle(product.id);
                  if (wasLiked) showRemovedFromWishlist();
                  else showAddedToWishlist();
                } catch (err) {
                  showAlert('Wishlist', err.message || t('errorGeneric'));
                }
              }}
              className="absolute left-3 top-3 h-10 w-10 items-center justify-center rounded-full bg-white/95"
            >
              <Ionicons
                name={liked ? 'heart' : 'heart-outline'}
                size={20}
                color={liked ? '#DC2626' : colors.navyDeep}
              />
            </Pressable>
          </Pressable>

          {imageUris.length > 1 ? (
            <View className="flex-row justify-center gap-1.5 py-3">
              {imageUris.map((uri, idx) => (
                <Pressable
                  key={`${uri}-${idx}`}
                  onPress={() => setImageIndex(idx)}
                  className={`h-2.5 w-2.5 rounded-full ${idx === imageIndex ? 'bg-storeOrange' : 'bg-[#ddd]'}`}
                />
              ))}
            </View>
          ) : (
            <View className="h-3" />
          )}

          <View className="px-4 pb-4">
            <Text className="text-xl font-bold uppercase text-black">{product.title || product.name}</Text>
            <View className="mt-1 flex-row items-center">
              {[0, 1, 2, 3, 4].map((i) => (
                <Ionicons key={i} name="star-outline" size={14} color="#9CA3AF" />
              ))}
              <Text className="ml-1 text-sm text-muted">0</Text>
            </View>
            {product.details ? (
              <Text className="mt-2 text-sm leading-5 text-muted">{product.details}</Text>
            ) : null}
            <Text className="mt-2 text-sm text-muted">
              {[
                product.material ? `Material: ${product.material}` : null,
                product.size ? `Size: ${product.size}` : null,
                `Washable: ${product.washable === false || product.washable === 0 ? 'No' : 'Yes'}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>

            <View className="mt-4 flex-row items-center gap-3">
              <View className="rounded-full border border-[#333B8A]/15 bg-white px-4 py-3 shadow-sm">
                <Text className="font-bold text-navy">{formatMoney(price, currency)}</Text>
              </View>
              <Button
                title="PAY NOW"
                className="flex-1"
                loading={busy}
                disabled={product.status === 'sold'}
                onPress={async () => {
                  try {
                    setBusy(true);
                    await addItem(product.id, 1);
                    showAddedToCart();
                    setTimeout(() => navigation.navigate('Checkout', { fromCart: true }), 500);
                  } catch (e) {
                    showAlert('Error', e.message || t('errorGeneric'));
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </View>
          </View>
        </View>

        <View className="mt-6 items-center px-4">
          <Text className="text-center text-base font-bold text-navyDeep">Ready to Complete Your Purchase?</Text>
          <Text className="mt-2 text-center text-sm text-muted">
            Click 'PAY NOW' above to proceed to secure checkout where you can enter your payment details and
            shipping address.
          </Text>
        </View>
      </ScrollView>

      <ImageLightbox
        visible={lightbox}
        images={imageUris}
        index={imageIndex}
        onClose={() => setLightbox(false)}
      />
    </Screen>
  );
}
