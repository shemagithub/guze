import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { apiFetch } from '../utils/apiClient';
import { BACKEND_ORIGIN } from '../config/api';
import CurrencySelector from './CurrencySelector';
import HeaderMenuCard from './HeaderMenuCard';
import GuzeMenuButton from './GuzeMenuButton';

/** Same asset as guze_project Navbar (`~assets/img/img-guze-menu-logo.png`) */
const localLogo = require('../../assets/brand/img-guze-menu-logo.png');

function resolveLogo(url) {
  if (!url) return null;
  if (String(url).startsWith('http')) return url;
  if (String(url).startsWith('/')) return `${BACKEND_ORIGIN}${url}`;
  return `${BACKEND_ORIGIN}/${url}`;
}

/**
 * Persistent top navbar — logo + search/currency/wishlist/cart/avatar.
 * Avatar (next to cart) opens the soft pill menu card.
 */
export default function AppHeader() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { count } = useCart();
  const { ids } = useWishlist();
  const [logoUri, setLogoUri] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { response, data } = await apiFetch('/company-settings/public/basic');
        if (response.ok) {
          const url = resolveLogo(data?.data?.company_logo_url || data?.company_logo_url);
          if (url) setLogoUri(url);
        }
      } catch {
        /* use local logo */
      }
    })();
  }, []);

  const onMenuPress = () => {
    setMenuOpen((v) => !v);
  };

  return (
    <View style={{ paddingTop: insets.top }} className="border-b border-[#333B8A]/10 bg-white">
      <View className="h-14 flex-row items-center justify-between px-3">
        <Pressable
          onPress={() => navigation.navigate('MainTabs', { screen: 'HomeTab' })}
          className="items-center justify-center"
        >
          <Image
            source={logoUri ? { uri: logoUri } : localLogo}
            style={{ width: 112, height: 40 }}
            contentFit="contain"
          />
        </Pressable>

        <View className="flex-row items-center gap-1">
          <Pressable onPress={() => navigation.navigate('Search')} className="p-2">
            <Ionicons name="search" size={22} color={colors.navyDeep} />
          </Pressable>

          <CurrencySelector />

          <Pressable onPress={() => navigation.navigate('Wishlist')} className="relative p-2">
            <Ionicons name="heart-outline" size={22} color={colors.navyDeep} />
            <View className="absolute right-0 top-0 h-[18px] min-w-[18px] items-center justify-center rounded-full bg-storeOrange px-0.5">
              <Text className="text-[10px] font-bold text-navyDeep">
                {ids.length > 99 ? '99+' : ids.length}
              </Text>
            </View>
          </Pressable>

          <Pressable onPress={() => navigation.navigate('Cart')} className="relative p-2">
            <Ionicons name="cart-outline" size={22} color={colors.navyDeep} />
            <View className="absolute right-0 top-0 h-[18px] min-w-[18px] items-center justify-center rounded-full bg-storeOrange px-0.5">
              <Text className="text-[10px] font-bold text-navyDeep">
                {count > 99 ? '99+' : count}
              </Text>
            </View>
          </Pressable>

          <GuzeMenuButton
            open={menuOpen}
            onPress={onMenuPress}
            accessibilityLabel="Open menu"
          />
        </View>
      </View>

      <HeaderMenuCard
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        navigation={navigation}
      />
    </View>
  );
}
