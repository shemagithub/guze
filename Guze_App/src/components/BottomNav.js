import React, { useEffect, useRef } from 'react';
import {
  LayoutAnimation,
  Platform,
  Pressable,
  Text,
  UIManager,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useNavigationState } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { profileImageUrl } from '../config/api';
import { colors } from '../theme/colors';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export const TAB_ITEMS = [
  { name: 'HomeTab', label: 'Home', icon: 'home', outline: 'home-outline' },
  { name: 'ServicesTab', label: 'Services', icon: 'settings', outline: 'settings-outline' },
  { name: 'GalleryTab', label: 'Art Gallery', icon: 'color-palette', outline: 'color-palette-outline' },
  { name: 'StoreTab', label: 'Store', icon: 'storefront', outline: 'storefront-outline' },
  { name: 'ContactTab', label: 'Contact', icon: 'mail', outline: 'mail-outline' },
];

const TAB_ROUTE_ALIASES = {
  Home: 'HomeTab',
  HomeTab: 'HomeTab',
  Services: 'ServicesTab',
  ServicesTab: 'ServicesTab',
  Gallery: 'GalleryTab',
  GalleryTab: 'GalleryTab',
  Store: 'StoreTab',
  StoreTab: 'StoreTab',
  Contact: 'ContactTab',
  ContactTab: 'ContactTab',
};

function TabIcon({ meta, active }) {
  const color = active ? '#FFFFFF' : colors.navyDeep;
  const size = active ? 18 : 22;
  if (meta.icon === 'storefront') {
    return (
      <MaterialCommunityIcons
        name={active ? 'storefront' : 'storefront-outline'}
        size={size}
        color={color}
      />
    );
  }
  return <Ionicons name={active ? meta.icon : meta.outline} size={size} color={color} />;
}

/**
 * Casual floating pill menu — same tabs + profile.
 * Active tab expands and clearly shows its name label.
 */
export default function BottomNav({ activeTab, tabNavigation }) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { user, isAuthenticated } = useAuth();
  const avatar = user?.profile_image ? profileImageUrl(user.profile_image) : null;
  const prevFocused = useRef(null);

  const routeName = useNavigationState((state) => {
    if (!state) return null;
    const find = (s) => {
      if (!s) return null;
      const r = s.routes[s.index];
      if (r?.state) return find(r.state) || r.name;
      return r?.name;
    };
    return find(state);
  });

  const focused =
    (activeTab && TAB_ROUTE_ALIASES[activeTab]) ||
    TAB_ROUTE_ALIASES[routeName] ||
    null;

  useEffect(() => {
    if (focused && focused !== prevFocused.current) {
      LayoutAnimation.configureNext({
        duration: 220,
        update: { type: LayoutAnimation.Types.easeInEaseOut },
        create: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
        delete: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
      });
      prevFocused.current = focused;
    }
  }, [focused]);

  const goTab = (name) => {
    LayoutAnimation.configureNext({
      duration: 220,
      update: { type: LayoutAnimation.Types.easeInEaseOut },
      create: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
      delete: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
    });
    if (tabNavigation) {
      tabNavigation.navigate(name);
      return;
    }
    navigation.navigate('MainTabs', { screen: name });
  };

  const goProfile = () => {
    const target = isAuthenticated ? 'Profile' : 'Login';
    if (tabNavigation) {
      const parent = tabNavigation.getParent();
      if (parent) parent.navigate(target);
      else navigation.navigate(target);
    } else {
      navigation.navigate(target);
    }
  };

  return (
    <View
      pointerEvents="box-none"
      style={{
        paddingBottom: Math.max(insets.bottom, 8),
        paddingHorizontal: 12,
        paddingTop: 4,
        backgroundColor: colors.cream,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 60,
          paddingHorizontal: 6,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: '#FFFFFF',
          borderWidth: 1,
          borderColor: 'rgba(44, 44, 108, 0.08)',
          shadowColor: '#2c2c6c',
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.1,
          shadowRadius: 14,
          elevation: 8,
        }}
      >
        {TAB_ITEMS.map((meta) => {
          const isFocused = focused === meta.name;
          return (
            <Pressable
              key={meta.name}
              onPress={() => goTab(meta.name)}
              accessibilityRole="button"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={meta.label}
              hitSlop={4}
              style={{
                flexGrow: isFocused ? 1.85 : 1,
                flexShrink: isFocused ? 0 : 1,
                flexBasis: 0,
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: isFocused ? 96 : 36,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  alignSelf: isFocused ? 'stretch' : 'center',
                  maxWidth: '100%',
                  borderRadius: 999,
                  paddingVertical: 10,
                  paddingHorizontal: isFocused ? 12 : 8,
                  backgroundColor: isFocused ? colors.navyDeep : 'transparent',
                  gap: isFocused ? 6 : 0,
                }}
              >
                <TabIcon meta={meta} active={isFocused} />
                {isFocused ? (
                  <Text
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    style={{
                      flexShrink: 1,
                      color: '#FFFFFF',
                      fontSize: 12,
                      fontWeight: '700',
                      letterSpacing: 0.1,
                    }}
                  >
                    {meta.label}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          );
        })}

        <Pressable
          onPress={goProfile}
          accessibilityRole="button"
          accessibilityLabel="Profile"
          hitSlop={6}
          style={{
            width: 40,
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 4,
          }}
        >
          {avatar ? (
            <Image
              source={{ uri: avatar }}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                borderWidth: 2,
                borderColor: colors.peach,
              }}
              contentFit="cover"
            />
          ) : (
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.peach,
                borderWidth: 1,
                borderColor: 'rgba(44, 44, 108, 0.12)',
              }}
            >
              <Ionicons name="person-outline" size={16} color={colors.navyDeep} />
            </View>
          )}
        </Pressable>
      </View>
    </View>
  );
}
