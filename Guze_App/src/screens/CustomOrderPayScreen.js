import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import Screen from '../components/Screen';
import Button from '../components/Button';
import { apiFetch, authHeaders } from '../utils/apiClient';
import { useAuth } from '../contexts/AuthContext';
import { useApp } from '../contexts/AppContext';
import { colors } from '../theme/colors';
import {
  formatCustomOrderAmount,
  getCustomOrderDisplayStatus,
  isCustomOrderPaymentDue,
} from '../utils/customOrderPayment';
import { showAlert } from '../contexts/AlertContext';

const cardIcon = require('../../assets/pay/Card.png');
const phoneIcon = require('../../assets/pay/phone.png');
const mtnLogo = require('../../assets/pay/momo.jpg');
const airtelLogo = require('../../assets/pay/airtel.png');

function normalizeMobilePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('250') && digits.length >= 12) return digits.slice(0, 12);
  if (digits.startsWith('0') && digits.length >= 10) return digits.slice(0, 10);
  if (digits.length === 9) return `0${digits}`;
  return digits;
}

function isValidRwandaMobile(raw) {
  const p = normalizeMobilePhone(raw);
  return /^(07\d{8}|2507\d{8})$/.test(p);
}

/**
 * Pay a quoted custom order via XentriPay (card / mobile money).
 */
export default function CustomOrderPayScreen({ route, navigation }) {
  const order = route.params?.order;
  const { token, isAuthenticated } = useAuth();
  const { currency, convertFromRwf } = useApp();

  const [method, setMethod] = useState('mobile');
  const [mobileProvider, setMobileProvider] = useState('mtn');
  const [mobilePhone, setMobilePhone] = useState(() => normalizeMobilePhone(order?.phone || ''));
  const [busy, setBusy] = useState(false);

  const amountLabel = useMemo(
    () => formatCustomOrderAmount(order, convertFromRwf, currency),
    [order, convertFromRwf, currency]
  );

  const status = getCustomOrderDisplayStatus(order);

  const pay = async () => {
    if (!isAuthenticated || !token) {
      showAlert('Login required', 'Please log in to pay.', [
        { text: 'Log in', onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }
    if (!order?.id) {
      showAlert('Payment', 'Custom order not found.');
      return;
    }
    if (!isCustomOrderPaymentDue(order)) {
      showAlert('Payment', 'This custom order does not require payment right now.');
      return;
    }
    if (method === 'mobile' && !isValidRwandaMobile(mobilePhone)) {
      showAlert('Phone', 'Enter a valid Rwanda mobile number (e.g. 0781234567).');
      return;
    }

    setBusy(true);
    try {
      const phoneForPay = method === 'mobile' ? normalizeMobilePhone(mobilePhone) : undefined;
      const { response, data } = await apiFetch('/payments/xentripay/custom-order/collect', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({
          customOrderId: order.id,
          method: method === 'card' ? 'card' : 'mobile',
          provider: method === 'card' ? 'visa' : mobileProvider,
          phone: phoneForPay,
        }),
      });

      if (!response.ok || data?.success === false) {
        throw new Error(data?.message || data?.error || 'Failed to start payment');
      }

      const payUrl =
        data?.paymentUrl || data?.checkoutUrl || data?.redirect_url || data?.url;

      if (method === 'card' && payUrl) {
        await WebBrowser.openBrowserAsync(String(payUrl));
        showAlert(
          'Payment',
          'Complete payment in the browser, then return here. Your order status will update shortly.',
          [{ text: 'OK', onPress: () => navigation.navigate('Profile') }]
        );
        return;
      }

      if (method === 'mobile') {
        showAlert(
          'Approve on phone',
          data?.message ||
            `Approve the ${mobileProvider.toUpperCase()} payment on your phone for custom order #${order.id}.`,
          [{ text: 'OK', onPress: () => navigation.navigate('Profile') }]
        );
        return;
      }

      showAlert('Payment', 'Payment request sent.', [
        { text: 'OK', onPress: () => navigation.navigate('Profile') },
      ]);
    } catch (e) {
      showAlert('Payment', e.message || 'Payment failed');
    } finally {
      setBusy(false);
    }
  };

  if (!order) {
    return (
      <Screen showTabs>
        <View className="flex-1 items-center justify-center px-8">
          <Text className="mb-4 text-center text-navyDeep">Custom order not found.</Text>
          <Button title="Back to profile" onPress={() => navigation.navigate('Profile')} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen showTabs>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140 }}>
        <Pressable
          onPress={() => navigation.goBack()}
          className="mb-4 h-9 w-9 items-center justify-center rounded-full border border-navyDeep/20 bg-white"
        >
          <Ionicons name="arrow-back" size={18} color={colors.navyDeep} />
        </Pressable>

        <Text className="mb-1 text-2xl font-bold text-black">Pay custom order</Text>
        <Text className="mb-4 text-muted">
          Order #{order.id} · {String(status).replace(/_/g, ' ')}
        </Text>

        <View className="mb-5 rounded-2xl border border-[#FFA500]/30 bg-[#FEF7DD] p-4">
          <Text className="text-sm text-muted">Amount due</Text>
          <Text className="mt-1 text-3xl font-bold text-navyDeep">{amountLabel}</Text>
          {order.quote_message ? (
            <Text className="mt-2 text-sm text-navyDeep/80">{order.quote_message}</Text>
          ) : null}
        </View>

        <View className="mb-4 rounded-2xl bg-white p-5 shadow-sm">
          <Text className="mb-4 text-lg font-bold text-black">Card or mobile money</Text>

          <View className="mb-5 flex-row border-b border-[#e5e7eb]">
            {[
              { id: 'card', label: 'Card', icon: cardIcon },
              { id: 'mobile', label: 'Mobile', icon: phoneIcon },
            ].map((tab) => {
              const active = method === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setMethod(tab.id)}
                  className={`flex-1 flex-row items-center justify-center gap-2 border-b-2 pb-3 ${
                    active ? 'border-navy' : 'border-transparent'
                  }`}
                >
                  <Image source={tab.icon} style={{ width: 22, height: 22 }} contentFit="contain" />
                  <Text className={`font-semibold ${active ? 'text-navyDeep' : 'text-muted'}`}>
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {method === 'mobile' ? (
            <>
              <View className="mb-4 flex-row gap-3">
                {[
                  { id: 'mtn', logo: mtnLogo, label: 'MTN' },
                  { id: 'airtel', logo: airtelLogo, label: 'Airtel' },
                ].map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => setMobileProvider(p.id)}
                    className={`h-28 flex-1 items-center justify-center overflow-hidden rounded-2xl border bg-white p-2 ${
                      mobileProvider === p.id ? 'border-navy' : 'border-[#e5e7eb]'
                    }`}
                  >
                    <Image source={p.logo} style={{ width: 72, height: 48 }} contentFit="contain" />
                    <Text className="mt-1 text-xs font-semibold text-navyDeep">{p.label}</Text>
                  </Pressable>
                ))}
              </View>
              <Text className="mb-2 text-sm font-semibold text-navyDeep">Mobile number</Text>
              <View className="mb-2 flex-row items-center gap-2">
                <View className="rounded-xl border border-black bg-cream px-3 py-3">
                  <Text className="font-semibold text-primary">+250</Text>
                </View>
                <TextInput
                  value={mobilePhone}
                  onChangeText={setMobilePhone}
                  keyboardType="phone-pad"
                  placeholder="0781234567"
                  placeholderTextColor="#9CA3AF"
                  className="flex-1 rounded-xl border border-black bg-cream px-3 py-3 text-base text-primary"
                />
              </View>
            </>
          ) : (
            <View className="mb-4 rounded-xl border border-[#3F4491]/25 bg-cream px-4 py-3">
              <Text className="font-semibold text-navy">XentriPay secure card checkout</Text>
              <Text className="mt-1 text-sm text-navyDeep/80">
                You will be redirected to complete Visa / Mastercard payment securely.
              </Text>
            </View>
          )}

          <Button title={`Pay ${amountLabel}`} onPress={pay} loading={busy} className="mt-2" />
        </View>
      </ScrollView>
    </Screen>
  );
}
