import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, brand } from '../theme/colors';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useApp } from '../contexts/AppContext';
import { apiFetch } from '../utils/apiClient';
import { BACKEND_ORIGIN } from '../config/api';

function resolveLogo(url) {
  if (!url) return null;
  if (String(url).startsWith('http')) return url;
  if (String(url).startsWith('/')) return `${BACKEND_ORIGIN}${url}`;
  return `${BACKEND_ORIGIN}/${url}`;
}

export default function Header({ title, showBack, showCart = true, showSearch, right }) {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { count } = useCart();
  const { ids } = useWishlist();
  const { currency } = useApp();
  const [logo, setLogo] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const { response, data } = await apiFetch('/company-settings/public/basic');
        if (response.ok) {
          setLogo(resolveLogo(data?.data?.company_logo_url || data?.company_logo_url));
        }
      } catch {
        /* ignore */
      }
    })();
  }, []);

  return (
    <View style={{ paddingTop: insets.top + 6 }} className="border-b border-border bg-cream px-3 pb-2.5">
      <View className="flex-row items-center justify-between">
        <View className="min-w-0 flex-1 flex-row items-center">
          {showBack ? (
            <Pressable onPress={() => navigation.goBack()} className="mr-1 p-1.5">
              <Ionicons name="chevron-back" size={26} color={colors.navy} />
            </Pressable>
          ) : logo ? (
            <Image source={{ uri: logo }} style={{ width: 40, height: 40 }} contentFit="contain" />
          ) : (
            <View className="mr-2 h-9 w-9 items-center justify-center rounded-full bg-navy">
              <Text className="text-xs font-bold text-cream">GZ</Text>
            </View>
          )}
          <Text className="ml-2 max-w-[160px] text-lg font-bold text-navyDeep" numberOfLines={1}>
            {title || brand.short}
          </Text>
        </View>

        <View className="flex-row items-center">
          <Pressable
            onPress={() => navigation.navigate('Settings')}
            className="mr-1 rounded-full bg-secondary px-2.5 py-1"
          >
            <Text className="text-xs font-bold text-navy">{currency}</Text>
          </Pressable>
          {showSearch ? (
            <Pressable onPress={() => navigation.navigate('Search')} className="p-2">
              <Ionicons name="search-outline" size={22} color={colors.navy} />
            </Pressable>
          ) : null}
          <Pressable onPress={() => navigation.navigate('Wishlist')} className="relative p-2">
            <Ionicons name="heart-outline" size={22} color={colors.navy} />
            {ids.length > 0 ? (
              <View className="absolute right-0.5 top-0.5 h-4 min-w-[16px] items-center justify-center rounded-full bg-storeOrange px-0.5">
                <Text className="text-[9px] font-bold text-white">{ids.length}</Text>
              </View>
            ) : null}
          </Pressable>
          {showCart ? (
            <Pressable onPress={() => navigation.navigate('Cart')} className="relative p-2">
              <Ionicons name="cart-outline" size={22} color={colors.navy} />
              {count > 0 ? (
                <View className="absolute right-0.5 top-0.5 h-4 min-w-[16px] items-center justify-center rounded-full bg-storeOrange px-0.5">
                  <Text className="text-[9px] font-bold text-white">{count > 99 ? '99+' : count}</Text>
                </View>
              ) : null}
            </Pressable>
          ) : null}
          {right}
        </View>
      </View>
    </View>
  );
}
