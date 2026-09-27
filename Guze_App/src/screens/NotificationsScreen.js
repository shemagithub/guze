import React, { useCallback, useEffect } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import { EmptyState, ScreenLoader } from '../components/States';
import { colors } from '../theme/colors';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';

function iconForType(type) {
  if (String(type || '').includes('payment')) return 'card-outline';
  if (String(type || '').includes('return')) return 'return-down-back-outline';
  if (String(type || '').includes('custom')) return 'color-palette-outline';
  if (String(type || '').includes('booking')) return 'calendar-outline';
  if (String(type || '').includes('order')) return 'bag-handle-outline';
  return 'notifications-outline';
}

function formatWhen(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString();
}

export default function NotificationsScreen({ navigation }) {
  const { isAuthenticated } = useAuth();
  const {
    items,
    loading,
    unread,
    permissionStatus,
    pushEnabled,
    refresh,
    markAllRead,
    openNotification,
    enablePush,
    refreshPermission,
    registerToken,
  } = useNotifications();

  useEffect(() => {
    if (!isAuthenticated) {
      navigation.replace('Login');
      return;
    }
    const onFocus = async () => {
      refresh();
      const status = await refreshPermission();
      // Ask OS once when still undecided; Settings alert only via "Allow" banner
      if (status === 'undetermined') {
        await registerToken({ promptIfDenied: false });
      } else if (status === 'granted') {
        await registerToken({ promptIfDenied: false });
      }
    };
    const unsub = navigation.addListener('focus', onFocus);
    return unsub;
  }, [navigation, isAuthenticated, refresh, refreshPermission, registerToken]);

  const onPressItem = useCallback(
    (item) => {
      openNotification(item);
    },
    [openNotification]
  );

  if (!isAuthenticated) return null;

  if (loading && !items.length) {
    return (
      <Screen showTabs>
        <ScreenLoader />
      </Screen>
    );
  }

  const needsPermission = !pushEnabled || permissionStatus !== 'granted';

  return (
    <Screen showTabs>
      <View className="flex-row items-center justify-between px-4 pb-2 pt-3">
        <Text className="text-2xl font-bold text-navyDeep">Notifications</Text>
        {unread > 0 ? (
          <Pressable onPress={markAllRead} hitSlop={8}>
            <Text className="text-sm font-semibold text-navy">Mark all read</Text>
          </Pressable>
        ) : null}
      </View>

      {needsPermission ? (
        <Pressable
          onPress={enablePush}
          className="mx-4 mb-3 flex-row items-center rounded-3xl border border-[#FFA500]/40 bg-white p-4"
        >
          <View className="mr-3 h-11 w-11 items-center justify-center rounded-full bg-[#FFA50022]">
            <Ionicons name="notifications-outline" size={22} color={colors.storeOrange} />
          </View>
          <View className="flex-1">
            <Text className="font-bold text-navyDeep">Enable phone alerts</Text>
            <Text className="mt-0.5 text-sm text-navy">
              Allow notifications so order and payment updates reach this device.
            </Text>
          </View>
          <Text className="ml-2 font-semibold text-storeOrange">Allow</Text>
        </Pressable>
      ) : null}

      {!items.length ? (
        <EmptyState
          title="You're all caught up"
          actionLabel="Continue shopping"
          onAction={() => navigation.navigate('MainTabs', { screen: 'StoreTab' })}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
          refreshing={loading}
          onRefresh={refresh}
          renderItem={({ item }) => {
            const unreadItem = !item.read_at;
            return (
              <Pressable
                onPress={() => onPressItem(item)}
                className={`mb-3 flex-row gap-3 rounded-3xl p-4 ${
                  unreadItem ? 'bg-white border border-[#FFA500]/35' : 'bg-white/80'
                }`}
              >
                <View
                  className="h-11 w-11 items-center justify-center rounded-full"
                  style={{ backgroundColor: unreadItem ? '#FFA50022' : '#333B8A12' }}
                >
                  <Ionicons
                    name={iconForType(item.type)}
                    size={22}
                    color={unreadItem ? colors.storeOrange : colors.navyDeep}
                  />
                </View>
                <View className="flex-1">
                  <View className="flex-row items-start justify-between gap-2">
                    <Text
                      className={`flex-1 text-base ${
                        unreadItem ? 'font-bold text-navyDeep' : 'font-semibold text-navyDeep'
                      }`}
                    >
                      {item.title}
                    </Text>
                    {unreadItem ? (
                      <View className="mt-1.5 h-2 w-2 rounded-full bg-storeOrange" />
                    ) : null}
                  </View>
                  <Text className="mt-1 text-sm leading-5 text-navy">{item.body}</Text>
                  <Text className="mt-2 text-xs text-muted">{formatWhen(item.created_at)}</Text>
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </Screen>
  );
}
