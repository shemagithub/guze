import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import Screen from '../components/Screen';
import Button from '../components/Button';
import { apiFetch, authHeaders } from '../utils/apiClient';
import { formatMoney } from '../utils/format';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useApp } from '../contexts/AppContext';
import { colors } from '../theme/colors';
import * as WebBrowser from 'expo-web-browser';
import { showAlert } from '../contexts/AlertContext';

const guzeLogo = require('../../assets/brand/img-guze-menu-logo.png');
const cardIcon = require('../../assets/pay/Card.png');
const phoneIcon = require('../../assets/pay/phone.png');
const visaLogo = require('../../assets/pay/visa.png');
const mastercardLogo = require('../../assets/pay/mastercard.png');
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
 * Dedicated payment picker — matches guze_project ChoosePaymentMethod screenshots.
 */
export default function ChoosePaymentMethodScreen({ route, navigation }) {
  const { token, isAuthenticated } = useAuth();
  const { clearCart } = useCart();
  const { t, currency, convertFromRwf } = useApp();

  const formData = route.params?.formData || {};
  const cartData = route.params?.cartData || { items: [], subtotal: 0, total: 0, discount: 0, shipping: 0 };
  const fromCart = route.params?.fromCart !== false;

  const [method, setMethod] = useState('card');
  const [cardProvider, setCardProvider] = useState('visa');
  const [mobileProvider, setMobileProvider] = useState('mtn');
  const [mobilePhone, setMobilePhone] = useState(
    () => normalizeMobilePhone(formData.phone || '') || ''
  );
  const [busy, setBusy] = useState(false);

  const displayTotal = useMemo(() => {
    const totalRwf = Math.max(
      0,
      Number(cartData.total || 0) + Number(cartData.shipping || 0)
    );
    return formatMoney(convertFromRwf(totalRwf), currency);
  }, [cartData, convertFromRwf, currency]);

  const receiptName = `${formData.firstName || ''} ${formData.lastName || ''}`.trim() || 'Customer';

  const pay = async () => {
    if (!isAuthenticated || !token) {
      showAlert('Login required', 'Please log in to pay.', [
        { text: 'Log in', onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }

    if (method === 'mobile' && !isValidRwandaMobile(mobilePhone)) {
      showAlert('Phone', 'Enter a valid Rwanda mobile number (e.g. 0781234567).');
      return;
    }

    setBusy(true);
    try {
      const phoneForOrder =
        method === 'mobile'
          ? normalizeMobilePhone(mobilePhone)
          : normalizeMobilePhone(formData.phone) || formData.phone || '';

      const preparedForm = {
        ...formData,
        phone: phoneForOrder,
      };

      const { response, data } = await apiFetch('/orders', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({
          paymentMethod: method,
          formData: preparedForm,
          cartData,
          fromCart,
          selectedCurrency: currency,
        }),
      });

      if (!response.ok || data?.success === false) {
        throw new Error(data?.message || data?.error || 'Failed to create order');
      }

      const order = data.order || data;
      const orderId = order.id || order.orderId || data.orderId;
      if (!orderId) throw new Error('Order created but no order id returned');

      // Order placed successfully — clear server + local cart right away.
      await clearCart();

      const collect = await apiFetch('/payments/xentripay/collect', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({
          orderId,
          method: method === 'card' ? 'card' : 'mobile',
          provider: method === 'card' ? cardProvider : mobileProvider,
          phone: method === 'mobile' ? phoneForOrder : undefined,
        }),
      });

      if (!collect.response.ok || collect.data?.success === false) {
        showAlert(
          'Order created',
          collect.data?.message ||
            'Your order was created, but payment could not be started. You can retry from My orders.',
          [{ text: 'View order', onPress: () => navigation.replace('OrderDetail', { orderId }) }]
        );
        return;
      }

      const payUrl =
        collect.data?.paymentUrl ||
        collect.data?.checkoutUrl ||
        collect.data?.redirect_url ||
        collect.data?.url;

      if (method === 'card' && payUrl) {
        await WebBrowser.openBrowserAsync(String(payUrl));
        navigation.replace('PaymentReturn', { orderId, clearCart: true });
        return;
      }

      if (method === 'mobile') {
        showAlert(
          'Approve on phone',
          collect.data?.message ||
            `Approve the ${mobileProvider.toUpperCase()} payment on your phone for order #${
              order.orderNumber || orderId
            }.`,
          [{ text: 'OK', onPress: () => navigation.replace('PaymentReturn', { orderId, clearCart: true }) }]
        );
        return;
      }

      navigation.replace('OrderDetail', { orderId });
    } catch (e) {
      showAlert('Payment', e.message || t('errorGeneric'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen showTabs>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
        <Text className="mb-4 text-2xl font-bold text-black">Choose your payment method</Text>

        <View className="mb-4 rounded-2xl bg-white p-5 shadow-sm">
          <Text className="mb-3 text-xs text-muted">
            Secure payments via XentriPay · Card & Mobile Money (MTN / Airtel)
          </Text>
          <Text className="mb-4 text-lg font-bold text-black">Card or mobile money</Text>

          {method === 'card' ? (
            <View className="mb-4 rounded-xl border border-[#3F4491]/25 bg-cream px-4 py-3">
              <Text className="font-semibold text-navy">XentriPay secure card checkout</Text>
              <Text className="mt-1 text-sm text-navyDeep/80">
                After you click Pay with card, XentriPay opens so you can complete Visa or Mastercard payment
                securely. This page stays open and confirms when payment succeeds.
              </Text>
            </View>
          ) : null}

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
                  <Image
                    source={tab.icon}
                    style={{ width: 20, height: 20, opacity: active ? 1 : 0.45 }}
                    contentFit="contain"
                  />
                  <Text className={`font-semibold ${active ? 'text-navy' : 'text-[#9CA3AF]'}`}>
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {method === 'card' ? (
            <>
              <View className="mb-4 rounded-xl border border-[#3F4491]/20 bg-cream px-3 py-2">
                <Text className="text-sm text-navy">
                  Select your card brand for reference. XentriPay checkout accepts Visa and Mastercard on one
                  secure page.
                </Text>
              </View>
              <View className="mb-4 flex-row gap-3">
                {[
                  { id: 'visa', logo: visaLogo },
                  { id: 'mastercard', logo: mastercardLogo },
                ].map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => setCardProvider(p.id)}
                    className={`h-24 flex-1 items-center justify-center rounded-2xl border bg-white p-3 ${
                      cardProvider === p.id ? 'border-navy' : 'border-[#e5e7eb]'
                    }`}
                  >
                    <Image source={p.logo} style={{ width: 88, height: 48 }} contentFit="contain" />
                  </Pressable>
                ))}
              </View>
              <Text className="mb-4 text-sm text-[#4B5563]">
                Selected:{' '}
                <Text className="font-semibold text-black">
                  {cardProvider === 'mastercard' ? 'Mastercard' : 'Visa'}
                </Text>
                {' · '}
                Total charged: <Text className="font-semibold text-black">{displayTotal}</Text>
              </Text>
            </>
          ) : (
            <>
              <View className="mb-4 flex-row gap-3">
                {[
                  { id: 'mtn', logo: mtnLogo },
                  { id: 'airtel', logo: airtelLogo },
                ].map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => setMobileProvider(p.id)}
                    className={`h-28 flex-1 items-center justify-center overflow-hidden rounded-2xl border bg-white p-2 ${
                      mobileProvider === p.id ? 'border-navy' : 'border-[#e5e7eb]'
                    }`}
                  >
                    <Image source={p.logo} style={{ width: '100%', height: '100%' }} contentFit="contain" />
                  </Pressable>
                ))}
              </View>

              <Text className="mb-2 text-sm font-bold text-black">Enter phone number for payment:</Text>
              <View className="mb-3 flex-row items-center gap-2">
                <Text className="text-sm font-medium text-[#374151]">+250</Text>
                <TextInput
                  value={mobilePhone}
                  onChangeText={setMobilePhone}
                  keyboardType="phone-pad"
                  placeholder="0781234567"
                  placeholderTextColor={colors.muted}
                  className="flex-1 rounded-xl border border-black bg-cream px-3 py-3 text-base text-primary"
                />
              </View>
              <Text className="mb-2 text-sm text-[#4B5563]">
                You will receive a prompt on your {mobileProvider === 'airtel' ? 'Airtel' : 'MTN'} phone to
                approve the payment.
              </Text>
              <Text className="mb-4 text-base font-bold text-black">Total: {displayTotal}</Text>
            </>
          )}

          <Button
            title={method === 'card' ? 'PAY WITH CARD' : 'PAY WITH MOBILE MONEY'}
            onPress={pay}
            loading={busy}
          />
        </View>

        <View className="overflow-hidden rounded-2xl border border-[#333B8A]/15 bg-white">
          <View className="border-b border-[#333B8A]/10 px-4 py-3">
            <Image source={guzeLogo} style={{ width: 100, height: 36 }} contentFit="contain" />
          </View>
          <View className="px-4 py-4">
            <Text className="mb-2 text-base font-bold text-black">Receipt to</Text>
            <Text className="text-navyDeep">{receiptName}</Text>
            <Text className="text-navyDeep">{formData.email || '—'}</Text>
            <Text className="text-navyDeep">
              {method === 'mobile'
                ? normalizeMobilePhone(mobilePhone) || formData.phone || '—'
                : formData.phone || '—'}
            </Text>

            {Array.isArray(cartData.items) && cartData.items.length ? (
              <View className="mt-4">
                <Text className="mb-1 font-bold text-black">Items</Text>
                {cartData.items.map((item) => (
                  <Text key={String(item.id || item.product_id)} className="text-sm text-navyDeep">
                    {item.name || item.product_name} × {item.quantity || 1}
                  </Text>
                ))}
              </View>
            ) : null}

            {(formData.address || formData.city) && (
              <View className="mt-4">
                <Text className="mb-1 font-bold text-black">Address</Text>
                <Text className="text-sm text-navyDeep">
                  {[formData.address, formData.city, formData.state, formData.country, formData.postalCode]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
              </View>
            )}

            <View className="mt-4 flex-row justify-between rounded-xl bg-cream px-3 py-3">
              <Text className="font-bold text-navyDeep">TOTAL</Text>
              <Text className="font-bold text-navyDeep">{displayTotal}</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
