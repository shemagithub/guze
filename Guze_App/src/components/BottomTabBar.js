import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { useAuth } from '../contexts/AuthContext';
import { profileImageUrl } from '../config/api';

const TABS = [
  { key: 'HomeTab', label: 'Home', icon: 'home-outline', iconActive: 'home' },
  { key: 'ServicesTab', label: 'Services', icon: 'settings-outline', iconActive: 'settings' },
  { key: 'GalleryTab', label: 'Art Gallery', icon: 'color-palette-outline', iconActive: 'color-palette' },
  { key: 'StoreTab', label: 'Store', icon: 'storefront-outline', iconActive: 'storefront' },
  { key: 'ContactTab', label: 'Contact', icon: 'mail-outline', iconActive: 'mail' },
];

/** Website bottom nav — always visible on main tabs */
export default function BottomTabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  const { user, isAuthenticated } = useAuth();
  const avatar = user?.profile_image || user?.profileImage;
  const avatarUri = avatar ? profileImageUrl(avatar) : null;
  const activeRoute = state.routes[state.index]?.name;

  return (
    <View
      style={{ paddingBottom: Math.max(insets.bottom, 6) }}
      className="border-t border-navy bg-white"
    >
      <View className="h-[58px] flex-row items-center px-1">
        {TABS.map((tab) => {
          const focused = activeRoute === tab.key;
          const route = state.routes.find((r) => r.name === tab.key);
          if (!route) return null;
          return (
            <Pressable
              key={tab.key}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  navigation.navigate(tab.key);
                }
              }}
              className="flex-1 items-center justify-center"
            >
              {focused ? <View className="mb-1 h-[3px] w-8 rounded-full bg-navy" /> : <View className="mb-1 h-[3px]" />}
              <Ionicons
                name={focused ? tab.iconActive : tab.icon}
                size={22}
                color={focused ? colors.navy : '#4A5568'}
              />
              <Text
                className={`mt-0.5 text-[10px] ${focused ? 'font-bold text-navy' : 'font-medium text-[#4A5568]'}`}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}

        <Pressable
          onPress={() => {
            if (isAuthenticated) navigation.navigate('ProfileTab');
            else navigation.navigate('Login');
          }}
          className="ml-1 mr-2 items-center justify-center"
        >
          {activeRoute === 'ProfileTab' ? (
            <View className="mb-1 h-[3px] w-8 rounded-full bg-navy" />
          ) : (
            <View className="mb-1 h-[3px]" />
          )}
          <View
            className={`h-9 w-9 items-center justify-center overflow-hidden rounded-full border bg-white ${
              activeRoute === 'ProfileTab' ? 'border-navy' : 'border-[#CBD5E1]'
            }`}
          >
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={{ width: 36, height: 36 }} contentFit="cover" />
            ) : (
              <Ionicons name="person-outline" size={18} color={colors.navy} />
            )}
          </View>
        </Pressable>
      </View>
    </View>
  );
}
