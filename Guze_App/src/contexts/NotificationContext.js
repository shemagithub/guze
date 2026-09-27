import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, Linking, Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { useAuth } from './AuthContext';
import { apiFetch, authHeaders } from '../utils/apiClient';
import { showAlert } from './AlertContext';

const ANDROID_CHANNEL_ID = 'guze-default';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const NotificationContext = createContext(null);

function getProjectId() {
  return (
    Constants?.expoConfig?.extra?.eas?.projectId ||
    Constants?.easConfig?.projectId ||
    null
  );
}

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: 'GUZE updates',
    description: 'Orders, payments, returns, and booking updates',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#FFA500',
    sound: 'default',
    enableVibrate: true,
    showBadge: true,
  });
}

/**
 * Request OS permission + return Expo push token.
 * Android 13+: channel must exist before the permission prompt works reliably.
 */
async function registerForPushNotificationsAsync({ promptIfDenied = false } = {}) {
  if (!Device.isDevice) {
    return { token: null, status: 'unavailable', reason: 'simulator' };
  }

  await ensureAndroidChannel();

  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  let canAskAgain = current.canAskAgain !== false;

  if (status !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
        allowDisplayInCarPlay: false,
      },
    });
    status = requested.status;
    canAskAgain = requested.canAskAgain !== false;
  }

  if (status !== 'granted') {
    if (promptIfDenied) {
      showAlert(
        'Enable notifications',
        'Turn on notifications in your phone settings so GUZE can alert you about orders, payments, and updates.',
        [
          { text: 'Not now', style: 'cancel' },
          {
            text: 'Open Settings',
            onPress: () => Linking.openSettings().catch(() => {}),
          },
        ]
      );
    }
    return { token: null, status, canAskAgain };
  }

  const projectId = getProjectId();
  if (!projectId) {
    console.warn('EAS projectId missing — cannot register Expo push token');
    return { token: null, status: 'granted', reason: 'no_project_id' };
  }

  try {
    const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
    return { token: tokenRes?.data || null, status: 'granted' };
  } catch (e) {
    console.warn('Push token error:', e?.message || e);
    return { token: null, status: 'granted', reason: e?.message || 'token_error' };
  }
}

export function NotificationProvider({ children, navigationRef }) {
  const { token, isAuthenticated, user } = useAuth();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState('undetermined');
  const [pushEnabled, setPushEnabled] = useState(false);
  const pushTokenRef = useRef(null);
  const navRef = useRef(navigationRef);
  const registeringRef = useRef(false);

  useEffect(() => {
    navRef.current = navigationRef;
  }, [navigationRef]);

  const refreshPermission = useCallback(async () => {
    try {
      const current = await Notifications.getPermissionsAsync();
      setPermissionStatus(current.status);
      setPushEnabled(current.status === 'granted');
      return current.status;
    } catch {
      return 'undetermined';
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!token || !isAuthenticated) {
      setItems([]);
      setUnread(0);
      return;
    }
    setLoading(true);
    try {
      const { response, data } = await apiFetch('/notifications?limit=50', {
        headers: authHeaders(token),
      });
      if (response.ok) {
        setItems(Array.isArray(data?.items) ? data.items : []);
        setUnread(Number(data?.unread || 0));
      }
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, [token, isAuthenticated]);

  const refreshUnread = useCallback(async () => {
    if (!token || !isAuthenticated) {
      setUnread(0);
      return;
    }
    try {
      const { response, data } = await apiFetch('/notifications/unread-count', {
        headers: authHeaders(token),
      });
      if (response.ok) setUnread(Number(data?.unread || 0));
    } catch {
      /* ignore */
    }
  }, [token, isAuthenticated]);

  const registerToken = useCallback(
    async ({ promptIfDenied = false } = {}) => {
      if (!token || !isAuthenticated) return false;
      if (registeringRef.current) return !!pushTokenRef.current;
      registeringRef.current = true;
      try {
        const result = await registerForPushNotificationsAsync({ promptIfDenied });
        setPermissionStatus(result.status || 'undetermined');
        setPushEnabled(result.status === 'granted' && !!result.token);

        if (!result.token) return false;

        pushTokenRef.current = result.token;
        const { response } = await apiFetch('/notifications/register-token', {
          method: 'POST',
          headers: authHeaders(token),
          body: JSON.stringify({
            token: result.token,
            platform: Platform.OS,
            deviceName: Device.modelName || Device.deviceName || null,
          }),
        });
        return response.ok;
      } catch (e) {
        console.warn('register push failed', e?.message);
        return false;
      } finally {
        registeringRef.current = false;
      }
    },
    [token, isAuthenticated]
  );

  const enablePush = useCallback(async () => {
    return registerToken({ promptIfDenied: true });
  }, [registerToken]);

  const unregisterToken = useCallback(async () => {
    const expoToken = pushTokenRef.current;
    pushTokenRef.current = null;
    setPushEnabled(false);
    if (!expoToken || !token) return;
    try {
      await apiFetch('/notifications/unregister-token', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ token: expoToken }),
      });
    } catch {
      /* ignore */
    }
  }, [token]);

  const markRead = useCallback(
    async (id) => {
      if (!token) return;
      setItems((prev) =>
        prev.map((n) =>
          String(n.id) === String(id) ? { ...n, read_at: n.read_at || new Date().toISOString() } : n
        )
      );
      setUnread((u) => Math.max(0, u - 1));
      try {
        await apiFetch(`/notifications/${id}/read`, {
          method: 'PATCH',
          headers: authHeaders(token),
        });
        const nextUnread = Math.max(0, unread - 1);
        Notifications.setBadgeCountAsync(nextUnread).catch(() => {});
      } catch {
        refresh();
      }
    },
    [token, refresh, unread]
  );

  const markAllRead = useCallback(async () => {
    if (!token) return;
    setItems((prev) =>
      prev.map((n) => ({ ...n, read_at: n.read_at || new Date().toISOString() }))
    );
    setUnread(0);
    Notifications.setBadgeCountAsync(0).catch(() => {});
    try {
      await apiFetch('/notifications/read-all', {
        method: 'POST',
        headers: authHeaders(token),
      });
    } catch {
      refresh();
    }
  }, [token, refresh]);

  const openNotification = useCallback(
    async (notification) => {
      const raw =
        notification?.data ||
        notification?.request?.content?.data ||
        {};
      const data = {
        ...raw,
        entityType: raw.entityType || notification?.entity_type || null,
        entityId: raw.entityId || notification?.entity_id || null,
        orderId: raw.orderId || null,
        customOrderId: raw.customOrderId || null,
        screen: raw.screen || null,
      };
      const id = notification?.id || data?.notificationId;
      if (id) await markRead(id);

      const nav = navRef.current?.current || navRef.current;
      if (!nav?.navigate) return;

      const screen = data.screen || data.entityType;
      if (screen === 'OrderDetail' || data.entityType === 'order') {
        nav.navigate('OrderDetail', {
          orderId: data.orderId || data.entityId,
        });
        return;
      }
      if (screen === 'Returns' || data.entityType === 'return') {
        nav.navigate('Returns');
        return;
      }
      if (screen === 'CustomOrderPay') {
        nav.navigate('CustomOrderPay', {
          order: { id: data.customOrderId || data.entityId },
        });
        return;
      }
      if (screen === 'Profile' || data.entityType === 'custom_order') {
        nav.navigate('Profile');
        return;
      }
      if (screen === 'Book' || data.entityType === 'booking') {
        nav.navigate('Book');
        return;
      }
      nav.navigate('Notifications');
    },
    [markRead]
  );

  // Create Android channel ASAP so permission prompt can appear on Android 13+
  useEffect(() => {
    ensureAndroidChannel().catch(() => {});
    refreshPermission();
  }, [refreshPermission]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setItems([]);
      setUnread(0);
      if (pushTokenRef.current) {
        unregisterToken();
      }
      return;
    }
    // Ask for permission + register device for push
    registerToken({ promptIfDenied: false });
    refresh();
  }, [isAuthenticated, token, user?.id, registerToken, refresh, unregisterToken]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      refreshPermission().then((status) => {
        if (status === 'granted' && isAuthenticated) {
          registerToken({ promptIfDenied: false });
        }
      });
      if (isAuthenticated) refreshUnread();
    });
    return () => sub.remove();
  }, [isAuthenticated, refreshUnread, refreshPermission, registerToken]);

  useEffect(() => {
    const received = Notifications.addNotificationReceivedListener(() => {
      refresh();
    });
    const response = Notifications.addNotificationResponseReceivedListener((res) => {
      openNotification({
        data: res?.notification?.request?.content?.data,
        id: res?.notification?.request?.content?.data?.notificationId,
      });
    });

    Notifications.getLastNotificationResponseAsync()
      .then((last) => {
        if (!last) return;
        const when = last.notification?.date;
        if (when && Date.now() - when > 60_000) return;
        openNotification({
          data: last?.notification?.request?.content?.data,
          id: last?.notification?.request?.content?.data?.notificationId,
        });
      })
      .catch(() => {});

    return () => {
      received.remove();
      response.remove();
    };
  }, [openNotification, refresh]);

  useEffect(() => {
    Notifications.setBadgeCountAsync(Math.max(0, unread)).catch(() => {});
  }, [unread]);

  const value = useMemo(
    () => ({
      items,
      unread,
      loading,
      permissionStatus,
      pushEnabled,
      refresh,
      refreshUnread,
      refreshPermission,
      markRead,
      markAllRead,
      openNotification,
      registerToken,
      enablePush,
    }),
    [
      items,
      unread,
      loading,
      permissionStatus,
      pushEnabled,
      refresh,
      refreshUnread,
      refreshPermission,
      markRead,
      markAllRead,
      openNotification,
      registerToken,
      enablePush,
    ]
  );

  return (
    <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
}
