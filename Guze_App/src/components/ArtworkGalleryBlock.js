import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Pressable,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ImageLightbox from './ImageLightbox';
import { galleryImageUrl } from '../config/api';
import { colors } from '../theme/colors';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useSuccess } from '../contexts/SuccessContext';
import { showAlert } from '../contexts/AlertContext';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_PAD = 16;
const IMAGE_W = SCREEN_W - CARD_PAD * 2 - 24;
const IMAGE_H = Math.round(IMAGE_W * 0.95);

function artworkImages(item) {
  return [item?.frontimage, item?.image1, item?.image2, item?.image3, item?.image4]
    .filter(Boolean)
    .map((k) => galleryImageUrl(k));
}

function isPrintAvailable(item) {
  const cfg = item?.print_config;
  if (cfg && typeof cfg.available === 'boolean') return cfg.available;
  if (typeof item?.print_available === 'boolean') return item.print_available;
  return true;
}

export function ArtworkGalleryBlock({ item }) {
  const navigation = useNavigation();
  const { items: cartItems, addItem, removeItem } = useCart();
  const { has, toggle } = useWishlist();
  const {
    showAddedToCart,
    showAddedToWishlist,
    showRemovedFromWishlist,
    showSuccess,
  } = useSuccess();
  const listRef = useRef(null);

  const images = useMemo(() => artworkImages(item), [item]);
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [busyCart, setBusyCart] = useState(false);
  const [busyWish, setBusyWish] = useState(false);

  const title = item?.title || item?.name || 'Artwork';
  const description = item?.description || '';
  const mediums = item?.medium_description || item?.mediums || 'Not specified';
  const artist = item?.artist || 'Unknown Artist';
  const inCart = cartItems.some((c) => Number(c.productId) === Number(item.id));
  const inWish = has(item.id);

  useEffect(() => {
    setIndex(0);
    listRef.current?.scrollToOffset?.({ offset: 0, animated: false });
  }, [item?.id]);

  const openDetail = () => {
    navigation.navigate('ArtworkDetail', { id: item.id, item });
  };

  const onBuy = () => {
    openDetail();
  };

  const onPrint = () => {
    navigation.navigate('Print', { item });
  };

  const onCart = async () => {
    if (busyCart) return;
    setBusyCart(true);
    try {
      if (inCart) {
        await removeItem(item.id);
        showSuccess({
          title: 'Successful',
          message: 'Item removed from your cart.',
        });
      } else {
        await addItem(item.id, 1);
        showAddedToCart();
      }
    } catch (e) {
      showAlert('Cart', e.message || 'Could not update cart');
    } finally {
      setBusyCart(false);
    }
  };

  const onWish = async () => {
    if (busyWish) return;
    setBusyWish(true);
    try {
      const wasLiked = inWish;
      await toggle(item.id);
      if (wasLiked) showRemovedFromWishlist();
      else showAddedToWishlist();
    } catch (e) {
      showAlert('Wishlist', e.message || 'Could not update wishlist');
    } finally {
      setBusyWish(false);
    }
  };

  const onScrollEnd = useCallback((e) => {
    const x = e.nativeEvent.contentOffset.x;
    const next = Math.round(x / IMAGE_W);
    if (next !== index && next >= 0 && next < images.length) setIndex(next);
  }, [images.length, index]);

  return (
    <View className="mb-10">
      {/* Image card — tap opens artwork detail / buy screen */}
      <Pressable
        onPress={openDetail}
        className="overflow-hidden rounded-2xl bg-white p-3"
        style={{
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.12,
          shadowRadius: 20,
          elevation: 6,
        }}
      >
        <View className="mb-2 flex-row items-center px-1">
          <Text
            numberOfLines={1}
            className="flex-1 text-center text-base font-semibold text-[#333B8A]"
          >
            {title}
            {images.length > 1 ? ` ${index + 1}` : ''}
          </Text>
          <Pressable
            onPress={(e) => {
              e?.stopPropagation?.();
              images.length && setLightbox(true);
            }}
            hitSlop={8}
            className="absolute right-0 h-8 w-8 items-center justify-center rounded-full bg-black/35"
          >
            <Ionicons name="expand-outline" size={14} color="#fff" />
          </Pressable>
        </View>

        <View className="overflow-hidden rounded-xl bg-[#f3f3f3]" style={{ height: IMAGE_H }}>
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
                  onPress={openDetail}
                  onLongPress={() => setLightbox(true)}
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
                    backgroundColor: i === index ? colors.storeOrange : 'rgba(255,255,255,0.7)',
                  }}
                />
              ))}
            </View>
          ) : null}
        </View>
      </Pressable>

      {/* Details on cream */}
      <Pressable onPress={openDetail} className="mt-5 px-1">
        <Text className="mb-4 text-2xl font-bold text-black">{title}</Text>

        <Text className="mb-2 text-lg font-bold text-black">Description:</Text>
        <Text className="mb-5 text-base leading-6 text-gray-700" numberOfLines={4}>
          {description || 'No description available'}
        </Text>

        <Text className="mb-2 text-lg font-bold text-black">Mediums:</Text>
        <Text className="mb-5 text-base leading-6 text-gray-700">{mediums}</Text>

        <Text className="mb-2 text-lg font-bold text-black">Artist:</Text>
        <Text className="mb-5 text-base leading-6 text-gray-700">{artist}</Text>
      </Pressable>

      <View className="flex-row flex-wrap items-center gap-2 px-1">
          <Pressable
            onPress={onBuy}
            className="rounded-full bg-[#ffb400] px-5 py-2.5"
            style={{
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.15,
              shadowRadius: 4,
              elevation: 2,
            }}
          >
            <Text className="text-sm font-bold text-white">BUY NOW</Text>
          </Pressable>

          {isPrintAvailable(item) ? (
            <Pressable
              onPress={onPrint}
              className="rounded-full border-2 border-[#2c2c6c] bg-white px-5 py-2"
            >
              <Text className="text-sm font-semibold text-[#2c2c6c]">PRINT</Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={onCart}
            disabled={busyCart}
            className={`h-11 w-11 items-center justify-center rounded-full border ${
              inCart
                ? 'border-[#2c2c6c] bg-[#2c2c6c]'
                : 'border-[#2c2c6c]/30 bg-[#F5E6E0]'
            }`}
          >
            <Ionicons
              name="cart-outline"
              size={20}
              color={inCart ? '#fff' : colors.navyDeep}
            />
          </Pressable>

          <Pressable
            onPress={onWish}
            disabled={busyWish}
            className={`h-11 w-11 items-center justify-center rounded-full border ${
              inWish
                ? 'border-[#2c2c6c] bg-[#2c2c6c]'
                : 'border-[#2c2c6c]/30 bg-[#F5E6E0]'
            }`}
          >
            <Ionicons
              name={inWish ? 'heart' : 'heart-outline'}
              size={20}
              color={inWish ? '#fff' : colors.navyDeep}
            />
          </Pressable>
      </View>

      <ImageLightbox
        visible={lightbox}
        images={images}
        index={index}
        onClose={() => setLightbox(false)}
        onIndexChange={setIndex}
      />
    </View>
  );
}

export default ArtworkGalleryBlock;
