import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNotifications } from '../contexts/NotificationContext';

/** Footer-style links from guze_project */
export const HEADER_MENU_LINKS = [
  { id: 'notifications', label: 'Notifications', icon: 'notifications-outline', action: { type: 'screen', name: 'Notifications' } },
  { id: 'help', label: 'Help Center', icon: 'help-circle-outline', action: { type: 'screen', name: 'Help' } },
  { id: 'returns', label: 'Returns Policy', icon: 'return-down-back-outline', action: { type: 'screen', name: 'Returns' } },
  { id: 'terms', label: 'Terms of Service', icon: 'document-text-outline', action: { type: 'screen', name: 'Terms' } },
  { id: 'privacy', label: 'Privacy Policy', icon: 'shield-checkmark-outline', action: { type: 'screen', name: 'Privacy' } },
  { id: 'shoes', label: 'Custom Shoes', icon: 'walk-outline', action: { type: 'tab', name: 'StoreTab' } },
  { id: 'gallery', label: 'Art Gallery', icon: 'color-palette-outline', action: { type: 'tab', name: 'GalleryTab' } },
  { id: 'custom', label: 'Custom Orders', icon: 'color-wand-outline', action: { type: 'screen', name: 'CustomOrder' } },
  { id: 'quill', label: 'GuzeQuill Books', icon: 'book-outline', action: { type: 'screen', name: 'GuzeQuill' } },
  { id: 'faq', label: 'FAQ', icon: 'chatbubbles-outline', action: { type: 'screen', name: 'Faq' } },
];

/**
 * Soft white pill menu card anchored under the header avatar (top-right).
 */
export default function HeaderMenuCard({ visible, onClose, navigation }) {
  const insets = useSafeAreaInsets();
  const { unread } = useNotifications();
  const scale = useRef(new Animated.Value(0.92)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      scale.setValue(0.92);
      opacity.setValue(0);
      Animated.parallel([
        Animated.spring(scale, { toValue: 1, friction: 7, tension: 80, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }),
      ]).start();
    }
  }, [visible, scale, opacity]);

  const go = (item) => {
    onClose?.();
    const { action } = item;
    if (action.type === 'tab') {
      navigation.navigate('MainTabs', { screen: action.name });
      return;
    }
    navigation.navigate(action.name);
  };

  const top = Math.max(insets.top, 8) + 52;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable className="flex-1 bg-black/15" onPress={onClose}>
        <Animated.View
          style={{
            position: 'absolute',
            top,
            right: 10,
            opacity,
            transform: [{ scale }],
            maxHeight: '78%',
          }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation?.()}
            style={{
              width: 252,
              backgroundColor: '#fff',
              borderRadius: 28,
              overflow: 'hidden',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.16,
              shadowRadius: 18,
              elevation: 10,
            }}
          >
            <View className="items-center border-b border-gray-100 py-3">
              <Pressable
                onPress={onClose}
                accessibilityLabel="Close menu"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: '#fff',
                  alignItems: 'center',
                  justifyContent: 'center',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.08,
                  shadowRadius: 4,
                  elevation: 2,
                }}
              >
                <Ionicons name="close" size={22} color="#9CA3AF" />
              </Pressable>
            </View>

            <ScrollView
              bounces={false}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingVertical: 8, paddingHorizontal: 10 }}
            >
              {HEADER_MENU_LINKS.map((item) => {
                const showBadge = item.id === 'notifications' && unread > 0;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => go(item)}
                    className="mb-1 flex-row items-center rounded-2xl px-3 py-2.5 active:bg-[#FEF7DD]"
                  >
                    <View className="relative mr-3 h-9 w-9 items-center justify-center rounded-full bg-[#F3F4F6]">
                      <Ionicons name={item.icon} size={18} color="#6B7280" />
                      {showBadge ? (
                        <View className="absolute -right-0.5 -top-0.5 h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#FFA500] px-0.5">
                          <Text className="text-[9px] font-bold text-[#2c2c6c]">
                            {unread > 99 ? '99+' : unread}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text className="flex-1 text-[14px] font-medium text-[#374151]">{item.label}</Text>
                    <Ionicons name="chevron-forward" size={14} color="#D1D5DB" />
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
