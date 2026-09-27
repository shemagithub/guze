import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import ImageLightbox from '../components/ImageLightbox';
import { ScreenLoader, ErrorState } from '../components/States';
import { apiFetch } from '../utils/apiClient';
import { galleryImageUrl } from '../config/api';
import { formatMoney } from '../utils/format';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { showAlert } from '../contexts/AlertContext';

const { width: SCREEN_W } = Dimensions.get('window');
const H_PAD = 16;
const CARD_INNER = 16;
const IMAGE_W = SCREEN_W - H_PAD * 2 - CARD_INNER * 2;
const IMAGE_H = Math.round(IMAGE_W * 0.92);

function artworkImages(item) {
  return [item?.frontimage, item?.image1, item?.image2, item?.image3, item?.image4]
    .filter(Boolean)
    .map((k) => galleryImageUrl(k));
}

function formatArtworkPrice(amountRwf, currency, convertFromRwf) {
  const rwf = Number(amountRwf) || 0;
  if (currency === 'RWF') {
    return `${Math.round(rwf).toLocaleString('en-US')}FRW`;
  }
  return formatMoney(convertFromRwf(rwf), currency);
}

/**
 * Artwork buy / detail screen — matches website /buy + attached screenshots.
 * Flow: Art Gallery item → this screen → PAY NOW → Checkout → payment.
 */
export default function ArtworkDetailScreen({ route, navigation }) {
  const { id, item: initial } = route.params || {};
  const { currency, convertFromRwf } = useApp();
  const { isAuthenticated } = useAuth();
  const listRef = useRef(null);

  const [item, setItem] = useState(initial || null);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState('');
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id && !initial?.id) return;
    const artworkId = id || initial.id;
    setLoading(true);
    setError('');
    try {
      const { response, data } = await apiFetch(`/gallery/${artworkId}`);
      if (!response.ok) throw new Error(data?.error || 'Artwork not found');
      setItem(data?.item || data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [id, initial?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const images = useMemo(() => artworkImages(item), [item]);

  useEffect(() => {
    setIndex(0);
    listRef.current?.scrollToOffset?.({ offset: 0, animated: false });
  }, [item?.id]);

  const onPayNow = () => {
    if (!item) return;
    if (!isAuthenticated) {
      showAlert('Login required', 'Please log in to purchase this artwork.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log in', onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }
    setBusy(true);
    navigation.navigate('Checkout', { galleryItem: item });
    setBusy(false);
  };

  if (loading && !item) {
    return (
      <Screen showTabs>
        <ScreenLoader />
      </Screen>
    );
  }

  if ((error || !item) && !loading) {
    return (
      <Screen showTabs>
        <ErrorState
          message={error || 'Artwork not found'}
          onRetry={load}
        />
      </Screen>
    );
  }

  const title = item.title || item.name || 'Artwork';
  const description = item.description || item.details || '';
  const mediums = item.medium_description || item.mediums || 'Not specified';
  const artist = item.artist || 'Unknown Artist';
  const priceLabel = formatArtworkPrice(item.price, currency, convertFromRwf);
  const priceRwfLabel = formatArtworkPrice(item.price, 'RWF', convertFromRwf);

  const onScrollEnd = (e) => {
    const x = e.nativeEvent.contentOffset.x;
    const next = Math.round(x / IMAGE_W);
    if (next >= 0 && next < images.length) setIndex(next);
  };

  return (
    <Screen showTabs>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: H_PAD, paddingBottom: 140 }}
      >
        <Pressable
          onPress={() => navigation.goBack()}
          className="mb-4 h-9 w-9 items-center justify-center rounded-full border border-black bg-white"
          style={{
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.12,
            shadowRadius: 4,
            elevation: 2,
          }}
        >
          <Ionicons name="arrow-back" size={18} color="#111" />
        </Pressable>

        <View
          className="overflow-hidden rounded-2xl bg-white p-4"
          style={{
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.12,
            shadowRadius: 20,
            elevation: 6,
          }}
        >
          {/* Image header */}
          <View className="mb-2 flex-row items-center">
            <Text
              numberOfLines={1}
              className="flex-1 text-center text-base font-semibold text-[#333B8A]"
            >
              {title}
              {images.length > 1 ? ` ${index + 1}` : ''}
            </Text>
            <Pressable
              onPress={() => images.length && setLightbox(true)}
              hitSlop={8}
              className="absolute right-0 h-8 w-8 items-center justify-center rounded-full bg-black/35"
            >
              <Ionicons name="expand-outline" size={14} color="#fff" />
            </Pressable>
          </View>

          <View
            className="mb-5 overflow-hidden rounded-xl bg-[#f3f3f3]"
            style={{ height: IMAGE_H }}
          >
            {images.length ? (
              <FlatList
                ref={listRef}
                data={images}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                keyExtractor={(uri, i) => `${item.id}-${i}`}
                onMomentumScrollEnd={onScrollEnd}
                renderItem={({ item: uri }) => (
                  <Pressable
                    onPress={() => setLightbox(true)}
                    style={{ width: IMAGE_W, height: IMAGE_H }}
                  >
                    <Image
                      source={{ uri }}
                      style={{ width: IMAGE_W, height: IMAGE_H }}
                      contentFit="cover"
                      transition={200}
                    />
                  </Pressable>
                )}
              />
            ) : (
              <View className="flex-1 items-center justify-center">
                <Ionicons name="image-outline" size={40} color="#9CA3AF" />
              </View>
            )}

            {images.length > 1 ? (
              <View className="absolute bottom-3 left-0 right-0 flex-row justify-center">
                {images.map((_, i) => (
                  <View
                    key={i}
                    className="mx-0.5 h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: i === index ? '#FFA500' : 'rgba(255,255,255,0.7)',
                    }}
                  />
                ))}
              </View>
            ) : null}
          </View>

          <Text className="mb-4 text-2xl font-bold text-black">{title}</Text>

          <Text className="mb-2 text-lg font-bold text-black">Description:</Text>
          <Text className="mb-5 text-base leading-6 text-gray-700">
            {description || 'No description available'}
          </Text>

          <Text className="mb-2 text-lg font-bold text-black">Mediums:</Text>
          <Text className="mb-5 text-base leading-6 text-gray-700">{mediums}</Text>

          <Text className="mb-2 text-lg font-bold text-black">Artist:</Text>
          <Text className="mb-5 text-base leading-6 text-gray-700">{artist}</Text>

          <View className="border-t border-gray-200 pt-4">
            <View className="mb-3 items-center rounded-2xl bg-[#F5E6E0] px-4 py-4">
              {currency !== 'RWF' ? (
                <>
                  <Text className="text-sm text-gray-500 line-through">{priceRwfLabel}</Text>
                  <Text className="text-2xl font-bold text-black">{priceLabel}</Text>
                </>
              ) : (
                <Text className="text-2xl font-bold text-black">{priceLabel}</Text>
              )}
            </View>

            <Pressable
              onPress={onPayNow}
              disabled={busy}
              className="items-center rounded-2xl bg-[#FFA500] py-3.5"
              style={{
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.18,
                shadowRadius: 8,
                elevation: 4,
                opacity: busy ? 0.7 : 1,
              }}
            >
              <Text className="text-lg font-bold uppercase tracking-wide text-white">
                PAY NOW
              </Text>
            </Pressable>
          </View>
        </View>

        <View className="mt-6 items-center px-2">
          <Text className="text-center text-base font-bold text-navyDeep">
            Ready to Complete Your Purchase?
          </Text>
          <Text className="mt-2 text-center text-sm text-muted">
            Tap PAY NOW to continue to secure checkout with delivery details and payment.
          </Text>
        </View>
      </ScrollView>

      <ImageLightbox
        visible={lightbox}
        images={images}
        index={index}
        onClose={() => setLightbox(false)}
        onIndexChange={setIndex}
      />
    </Screen>
  );
}
