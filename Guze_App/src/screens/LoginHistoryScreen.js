import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import Button from '../components/Button';
import { ScreenLoader, ErrorState, EmptyState } from '../components/States';
import { apiFetch, authHeaders } from '../utils/apiClient';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme/colors';

function deviceLabel(userAgent) {
  const ua = String(userAgent || '');
  if (/Mobile|Android|iPhone/i.test(ua)) return 'Mobile';
  if (/Tablet|iPad/i.test(ua)) return 'Tablet';
  if (!ua) return 'Unknown device';
  return 'Desktop';
}

function deviceIcon(userAgent) {
  const label = deviceLabel(userAgent);
  if (label === 'Mobile') return 'phone-portrait-outline';
  if (label === 'Tablet') return 'tablet-portrait-outline';
  return 'laptop-outline';
}

function formatDateTime(value) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(value);
  }
}

function formatDate(value) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return String(value);
  }
}

function formatTime(value) {
  if (!value) return '';
  try {
    return new Date(value).toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

/** Overview-style stat row matching Profile Account Overview cards */
function OverviewRow({ icon, iconColor, label, value, onPress }) {
  const content = (
    <View className="mb-2 flex-row items-center rounded-2xl bg-creamSoft px-4 py-4">
      <Ionicons name={icon} size={22} color={iconColor} />
      <Text className="ml-3 flex-1 font-semibold text-muted">{label}</Text>
      <Text className="mr-2 text-lg font-bold text-navyDeep" numberOfLines={1}>
        {value}
      </Text>
      {onPress ? <Ionicons name="chevron-down" size={16} color={colors.muted} /> : null}
    </View>
  );
  if (onPress) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button">
        {content}
      </Pressable>
    );
  }
  return content;
}

function LoginRow({ item, expanded, onToggle }) {
  const ok = item.success === true || item.success === 1 || item.success === '1';
  const method = String(item.login_method || 'email').toUpperCase();

  return (
    <Pressable
      onPress={onToggle}
      className="mb-3 overflow-hidden rounded-2xl border border-[#333B8A]/10 bg-white"
      style={{
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
      }}
    >
      <View className="flex-row items-center px-4 py-4">
        <View
          className={`mr-3 h-11 w-11 items-center justify-center rounded-full ${
            ok ? 'bg-green-100' : 'bg-red-100'
          }`}
        >
          <Ionicons
            name={ok ? 'checkmark-circle' : 'close-circle'}
            size={22}
            color={ok ? '#16A34A' : '#DC2626'}
          />
        </View>

        <View className="min-w-0 flex-1">
          <Text className="font-bold text-navyDeep" numberOfLines={1}>
            {ok ? 'Successful login' : 'Failed login attempt'}
          </Text>
          <Text className="mt-0.5 text-sm text-muted" numberOfLines={1}>
            {formatDateTime(item.login_time)}
          </Text>
        </View>

        <View className="ml-2 items-end">
          <Text className="text-sm font-semibold text-navyDeep">{formatDate(item.login_time)}</Text>
          <Text className="text-xs text-muted">{formatTime(item.login_time)}</Text>
        </View>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={16}
          color={colors.muted}
          style={{ marginLeft: 8 }}
        />
      </View>

      {expanded ? (
        <View className="border-t border-border bg-creamSoft px-4 py-3">
          <View className="mb-2 flex-row items-center">
            <View className="rounded-full bg-[#EEF2FF] px-2.5 py-1">
              <Text className="text-[10px] font-bold text-navy">{method}</Text>
            </View>
          </View>
          {item.ip_address ? (
            <View className="mb-1.5 flex-row items-center">
              <Ionicons name="globe-outline" size={14} color={colors.muted} />
              <Text className="ml-2 text-sm text-navyDeep">{item.ip_address}</Text>
            </View>
          ) : null}
          <View className="flex-row items-center">
            <Ionicons name={deviceIcon(item.user_agent)} size={14} color={colors.muted} />
            <Text className="ml-2 text-sm text-navyDeep">{deviceLabel(item.user_agent)}</Text>
          </View>
        </View>
      ) : null}
    </Pressable>
  );
}

/**
 * Login History — Profile-style cream UI with overview stats + expandable login rows.
 */
export default function LoginHistoryScreen({ navigation }) {
  const { token, isAuthenticated } = useAuth();
  const [logins, setLogins] = useState([]);
  const [stats, setStats] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const load = useCallback(
    async (nextPage = 1, append = false) => {
      if (!token) return;
      if (append) setLoadingMore(true);
      else {
        setLoading(true);
        setError('');
      }
      try {
        const [historyRes, statsRes] = await Promise.all([
          apiFetch(`/login-history/history?page=${nextPage}&limit=15`, {
            headers: authHeaders(token),
          }),
          nextPage === 1
            ? apiFetch('/login-history/stats', { headers: authHeaders(token) })
            : Promise.resolve({ response: { ok: false }, data: null }),
        ]);

        if (!historyRes.response.ok) {
          throw new Error(
            historyRes.data?.message || historyRes.data?.error || 'Failed to load login history'
          );
        }

        const payload = historyRes.data?.data || historyRes.data || {};
        const rows = Array.isArray(payload.logins)
          ? payload.logins
          : Array.isArray(payload)
            ? payload
            : [];
        const pagination = payload.pagination || {};

        setLogins((prev) => (append ? [...prev, ...rows] : rows));
        setHasMore(Boolean(pagination.hasMore));
        setPage(nextPage);

        if (statsRes.response?.ok) {
          setStats(statsRes.data?.data || statsRes.data || null);
        }
      } catch (e) {
        setError(e.message || 'Failed to load login history');
        if (!append) setLogins([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [token]
  );

  useEffect(() => {
    if (!isAuthenticated) {
      navigation.replace('Login');
      return;
    }
    load(1, false);
  }, [isAuthenticated, load, navigation]);

  if (!isAuthenticated) {
    return (
      <Screen showTabs>
        <EmptyState
          title="Please log in"
          message="Sign in to view your login history."
          actionLabel="Log in"
          onAction={() => navigation.navigate('Login')}
        />
      </Screen>
    );
  }

  if (loading && !logins.length) {
    return (
      <Screen showTabs>
        <ScreenLoader />
      </Screen>
    );
  }

  if (error && !logins.length) {
    return (
      <Screen showTabs>
        <ErrorState message={error} onRetry={() => load(1, false)} />
      </Screen>
    );
  }

  return (
    <Screen showTabs>
      <FlatList
        data={logins}
        keyExtractor={(item, index) => String(item.id || `${item.login_time}-${index}`)}
        contentContainerStyle={{ padding: 16, paddingBottom: 140 }}
        refreshing={loading}
        onRefresh={() => load(1, false)}
        ListHeaderComponent={
          <View>
            <View className="mb-4 flex-row items-center">
              <Pressable
                onPress={() => navigation.goBack()}
                className="mr-3 h-9 w-9 items-center justify-center rounded-full border border-navyDeep/20 bg-white"
              >
                <Ionicons name="arrow-back" size={18} color={colors.navyDeep} />
              </Pressable>
              <View className="flex-1">
                <Text className="text-2xl font-bold text-navyDeep">Login History</Text>
                <Text className="text-sm text-muted">Security activity on your GUZE account</Text>
              </View>
            </View>

            <View className="mb-5 rounded-3xl border border-[#333B8A]/10 bg-white p-4">
              <Text className="mb-3 text-lg font-bold text-navyDeep">Account Overview</Text>
              <OverviewRow
                icon="time"
                iconColor="#2563EB"
                label="Total logins"
                value={String(stats?.totalLogins ?? logins.length ?? 0)}
              />
              <OverviewRow
                icon="calendar"
                iconColor="#16A34A"
                label="This month"
                value={String(stats?.monthlyLogins ?? 0)}
              />
              <OverviewRow
                icon="timer"
                iconColor="#7C3AED"
                label="Last login"
                value={stats?.lastLogin ? formatDate(stats.lastLogin) : 'Never'}
              />
            </View>

            <Text className="mb-3 text-lg font-bold text-navyDeep">Recent activity</Text>
          </View>
        }
        renderItem={({ item, index }) => {
          const id = item.id ?? `${item.login_time}-${index}`;
          return (
            <LoginRow
              item={item}
              expanded={expandedId === id}
              onToggle={() => setExpandedId((cur) => (cur === id ? null : id))}
            />
          );
        }}
        ListEmptyComponent={
          <View className="items-center rounded-3xl border border-[#333B8A]/10 bg-white px-6 py-10">
            <Ionicons name="time-outline" size={40} color={colors.muted} />
            <Text className="mt-3 text-center text-base font-semibold text-navyDeep">
              No login history available
            </Text>
            <Text className="mt-1 text-center text-sm text-muted">
              Your login activity will appear here after you sign in.
            </Text>
          </View>
        }
        ListFooterComponent={
          hasMore ? (
            <Button
              title={loadingMore ? 'Loading…' : 'Load more'}
              variant="outline"
              className="mt-2"
              loading={loadingMore}
              onPress={() => load(page + 1, true)}
            />
          ) : logins.length ? (
            <Text className="mt-2 mb-4 text-center text-xs text-muted">End of history</Text>
          ) : null
        }
      />
    </Screen>
  );
}
