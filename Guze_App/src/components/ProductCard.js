import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { productImageUrl } from '../config/api';
import { useWishlist } from '../contexts/WishlistContext';
import { useCart } from '../contexts/CartContext';
import { useSuccess } from '../contexts/SuccessContext';
import { colors } from '../theme/colors';
import { showAlert } from '../contexts/AlertContext';

function isWashable(value) {
  return value === 1 || value === '1' || value === true || value === 'true' || value === 'Yes';
}

/**
 * Full-width shoe card matching guze_project Store ShoeCard screenshots.
 */
export default function ProductCard({ product, onPress }) {
  const navigation = useNavigation();
  const { has, toggle } = useWishlist();
  const { addItem, items } = useCart();
  const { showAddedToCart, showCartUpdated, showAddedToWishlist, showRemovedFromWishlist } =
    useSuccess();
  const id = product.id;
  const liked = has(id);
  const inCart = items.some((i) => String(i.productId) === String(id));
  const isSoldOut = product.status === 'sold';
  const canReorder = product.reorder !== 'off';

  const detailParts = [
    product.material || null,
    product.size ? `Size: ${product.size}` : null,
    isWashable(product.washable) ? 'Washable' : product.washable != null ? 'Not washable' : null,
  ].filter(Boolean);

  const shortDescription = String(product.details || product.description || '')
    .replace(/\s+/g, ' ')
    .trim();

  const buyOrReorder = async () => {
    if (isSoldOut && !canReorder) {
      showAlert('Sold out', 'This item cannot be re-ordered right now.');
      return;
    }
    try {
      await addItem(id, 1);
      showAddedToCart('Your item was successfully added to cart.');
      setTimeout(() => navigation.navigate('ProductDetail', { id, product }), 450);
    } catch (e) {
      showAlert('Cart', e.message || 'Could not add item');
    }
  };

  const onCart = async () => {
    try {
      await addItem(id, 1);
      if (inCart) showCartUpdated();
      else showAddedToCart();
    } catch (e) {
      showAlert('Cart', e.message || 'Could not update cart');
    }
  };

  const onWish = async () => {
    try {
      const wasLiked = liked;
      await toggle(id);
      if (wasLiked) showRemovedFromWishlist();
      else showAddedToWishlist();
    } catch (e) {
      showAlert('Wishlist', e.message || 'Could not update wishlist');
    }
  };

  return (
    <Pressable
      onPress={onPress}
      className="mb-4 overflow-hidden rounded-2xl bg-white p-4 shadow-sm"
      style={{ shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 12, elevation: 2 }}
    >
      <View className="mb-3 overflow-hidden rounded-xl bg-white">
        <View className="aspect-[4/3] items-center justify-center bg-[#fafafa] p-3">
          <Image
            source={{ uri: productImageUrl(product.frontimage) }}
            style={{ width: '100%', height: '100%' }}
            contentFit="contain"
            transition={200}
          />
        </View>
      </View>

      <Text className="text-base font-bold uppercase tracking-wide text-black" numberOfLines={2}>
        {product.title || product.name}
      </Text>

      {shortDescription ? (
        <Text className="mt-1.5 text-sm leading-5 text-[#6B7280]" numberOfLines={2}>
          {shortDescription}
        </Text>
      ) : null}

      <View className="mt-2.5 flex-row items-start justify-between gap-2">
        <Text className="min-w-0 flex-1 text-xs leading-5 text-[#6B7280]">
          {detailParts.join(' · ')}
        </Text>
        <View
          className={`shrink-0 rounded-full px-2.5 py-0.5 ${
            isSoldOut ? 'bg-[#FCE4EC]' : 'bg-[#E8F5E9]'
          }`}
        >
          <Text
            className={`text-[10px] font-semibold ${
              isSoldOut ? 'text-[#B71C1C]' : 'text-[#2E7D32]'
            }`}
          >
            {isSoldOut ? 'Sold out' : 'Available'}
          </Text>
        </View>
      </View>

      <View className="mt-4 flex-row items-center gap-2">
        <Pressable
          onPress={(e) => {
            e?.stopPropagation?.();
            buyOrReorder();
          }}
          disabled={isSoldOut && !canReorder}
          className={`min-w-0 flex-[2] items-center rounded-full py-2.5 ${
            isSoldOut
              ? canReorder
                ? 'bg-[#9CA3AF]'
                : 'bg-gray-400 opacity-60'
              : 'bg-storeOrange'
          }`}
        >
          <Text className="text-xs font-bold uppercase tracking-wide text-white">
            {isSoldOut ? 'RE-ORDER' : 'BUY NOW'}
          </Text>
        </Pressable>

        <Pressable
          onPress={(e) => {
            e?.stopPropagation?.();
            onWish();
          }}
          className={`h-10 w-10 items-center justify-center rounded-full border ${
            liked || isSoldOut ? 'border-navy bg-navy' : 'border-[#D1D5DB] bg-white'
          }`}
        >
          <Ionicons
            name={liked ? 'heart' : 'heart-outline'}
            size={18}
            color={liked || isSoldOut ? '#fff' : colors.navyDeep}
          />
        </Pressable>

        <Pressable
          onPress={(e) => {
            e?.stopPropagation?.();
            onCart();
          }}
          className={`h-10 w-10 items-center justify-center rounded-full border ${
            inCart ? 'border-navy bg-navy' : 'border-[#D1D5DB] bg-white'
          }`}
        >
          <Ionicons name="cart-outline" size={18} color={inCart ? '#fff' : '#6B7280'} />
        </Pressable>
      </View>
    </Pressable>
  );
}
