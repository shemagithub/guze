import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import Input from '../components/Input';
import Button from '../components/Button';
import { apiFetch, authHeaders } from '../utils/apiClient';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme/colors';
import { showAlert } from '../contexts/AlertContext';

function stripHtml(html) {
  return String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const DEFAULT_POLICY = [
  {
    title: 'Overview',
    body: 'GUZE Kustomz wants you to love your purchase. Most unused items may be returned within 30 days of delivery with proof of purchase.',
  },
  {
    title: 'Eligibility',
    body: '• Item must be unused and in original condition with tags where applicable\n• Custom, personalized, or made-to-order pieces are generally not returnable\n• Gallery artworks may have special conditions shown at purchase',
  },
  {
    title: 'How to start a return',
    body: '1. Contact support or submit a return request below with your order ID and reason\n2. Wait for approval and return instructions\n3. Ship the item securely as directed\n4. Refunds are processed after we inspect the return (typically 5–7 business days)',
  },
  {
    title: 'Refunds',
    body: 'Approved refunds go back to your original payment method. Shipping fees may be non-refundable unless the return is due to our error.',
  },
];

export default function ReturnsScreen({ navigation }) {
  const { token, isAuthenticated } = useAuth();
  const [policyText, setPolicyText] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [orderId, setOrderId] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState({ Overview: true });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const terms = await apiFetch('/company-settings/public/terms');
      const sections = terms.data?.data?.sections || terms.data?.sections || {};
      if (sections.refund_policy) setPolicyText(stripHtml(sections.refund_policy));

      if (token) {
        const { response, data } = await apiFetch('/returns/me', {
          headers: authHeaders(token),
        });
        if (response.ok) setItems(Array.isArray(data) ? data : data?.returns || []);
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async () => {
    if (!isAuthenticated) {
      showAlert('Login required', 'Please log in to request a return.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Login', onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }
    if (!orderId.trim() || !reason.trim()) {
      showAlert('Returns', 'Enter order ID and reason.');
      return;
    }
    setBusy(true);
    try {
      const { response, data } = await apiFetch('/returns', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ order_id: orderId.trim(), reason: reason.trim() }),
      });
      if (!response.ok) throw new Error(data?.error || data?.message || 'Failed');
      setOrderId('');
      setReason('');
      await load();
      showAlert('Submitted', 'Return request sent.');
    } catch (e) {
      showAlert('Returns', e.message);
    } finally {
      setBusy(false);
    }
  };

  const policyBlocks = policyText
    ? [{ title: 'Refund & Returns Policy', body: policyText }]
    : DEFAULT_POLICY;

  return (
    <Screen showTabs>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <View className="mb-5 items-center">
          <View className="mb-3 h-12 w-12 items-center justify-center rounded-full bg-[#FFA500]/20">
            <Ionicons name="return-down-back-outline" size={26} color={colors.storeOrange} />
          </View>
          <Text className="text-2xl font-bold text-navyDeep">Returns Policy</Text>
          <Text className="mt-2 text-center text-sm text-gray-600">
            How returns and refunds work at GUZE Kustomz
          </Text>
        </View>

        {loading ? (
          <View className="items-center py-8">
            <ActivityIndicator size="large" color={colors.navyDeep} />
          </View>
        ) : (
          policyBlocks.map((block) => {
            const open = expanded[block.title] !== false;
            return (
              <View
                key={block.title}
                className="mb-3 overflow-hidden rounded-2xl border border-gray-200 bg-white"
              >
                <Pressable
                  onPress={() =>
                    setExpanded((p) => ({ ...p, [block.title]: !(p[block.title] !== false) }))
                  }
                  className="flex-row items-center px-4 py-4"
                >
                  <Text className="mr-3 flex-1 text-base font-semibold text-navyDeep">
                    {block.title}
                  </Text>
                  <Ionicons
                    name={open ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#9CA3AF"
                  />
                </Pressable>
                {open ? (
                  <View className="border-t border-gray-100 px-4 pb-4 pt-3">
                    <Text className="text-sm leading-6 text-gray-600">{block.body}</Text>
                  </View>
                ) : null}
              </View>
            );
          })
        )}

        <View className="mt-4 rounded-3xl border border-[#333B8A]/10 bg-white p-4">
          <Text className="mb-3 text-lg font-bold text-navyDeep">Request a return</Text>
          <Input label="Order ID" value={orderId} onChangeText={setOrderId} />
          <Input label="Reason" value={reason} onChangeText={setReason} multiline />
          <Button title="Submit return request" onPress={submit} loading={busy} />
        </View>

        <Text className="mb-2 mt-6 text-lg font-bold text-navyDeep">Your requests</Text>
        {!items.length ? (
          <View className="items-center rounded-2xl bg-white px-4 py-8">
            <Text className="text-sm text-gray-500">No return requests yet</Text>
          </View>
        ) : (
          items.map((item, i) => (
            <View key={item.id || i} className="mb-3 rounded-2xl border border-gray-200 bg-white p-4">
              <Text className="font-bold text-navyDeep">
                Order #{item.order_id || item.orderId}
              </Text>
              <Text className="mt-1 capitalize text-navy">{item.status || 'pending'}</Text>
              <Text className="mt-2 text-sm text-muted">{item.reason}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}
