import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Screen from '../components/Screen';
import Input from '../components/Input';
import Button from '../components/Button';
import { ScreenLoader } from '../components/States';
import { apiFetch, authHeaders } from '../utils/apiClient';
import { formatMoney, productPrice } from '../utils/format';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useApp } from '../contexts/AppContext';
import { showAlert } from '../contexts/AlertContext';

const FIELD_LABELS = {
  firstName: 'First name',
  lastName: 'Last name',
  email: 'Email',
  phone: 'Phone',
  address: 'Street address',
  city: 'City',
  state: 'Province / State',
  country: 'Country',
  postalCode: 'ZIP / Postal code',
};

const REQUIRED_FIELDS = ['firstName', 'lastName', 'email', 'address', 'city', 'state', 'country', 'postalCode'];

function splitName(full = '') {
  const parts = String(full).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return { firstName: '', lastName: '' };
  if (parts.length === 1) return { firstName: parts[0], lastName: '' };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

function isBlank(v) {
  return v == null || String(v).trim() === '';
}

function normalizeRwPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('250') && digits.length >= 12) return digits.slice(0, 12);
  if (digits.startsWith('0') && digits.length >= 10) return digits.slice(0, 10);
  if (digits.length === 9) return `0${digits}`;
  return digits;
}

export default function CheckoutScreen({ route, navigation }) {
  const { token, user, isAuthenticated } = useAuth();
  const { items } = useCart();
  const { t, currency, convertFromRwf } = useApp();
  const galleryItem = route.params?.galleryItem;
  const scrollRef = useRef(null);

  const nameParts = splitName(user?.name || user?.Name || '');
  const [form, setForm] = useState({
    firstName: nameParts.firstName,
    lastName: nameParts.lastName,
    email: user?.email || user?.Email || '',
    phone: user?.phone || user?.Phone || '',
    address: '',
    city: '',
    state: '',
    country: 'Rwanda',
    postalCode: '',
  });
  const [errors, setErrors] = useState({});
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [coupon, setCoupon] = useState('');
  const [discount, setDiscount] = useState(0);
  const [shipping, setShipping] = useState(0);
  const [formError, setFormError] = useState('');

  const cartLines = useMemo(() => {
    if (galleryItem) {
      return [
        {
          productId: galleryItem.id,
          id: galleryItem.id,
          title: galleryItem.title || galleryItem.name,
          name: galleryItem.title || galleryItem.name,
          quantity: 1,
          price: Number(galleryItem.price) || 0,
          image: galleryItem.frontimage,
          type: 'gallery',
        },
      ];
    }
    return items;
  }, [galleryItem, items]);

  // Order totals in RWF (backend stores RWF + converts)
  const subtotalRwf = useMemo(
    () =>
      cartLines.reduce(
        (sum, item) => sum + (productPrice(item) || Number(item.price) || 0) * (item.quantity || 1),
        0
      ),
    [cartLines]
  );

  const totalRwf = Math.max(0, subtotalRwf - discount + shipping);
  const displaySubtotal = convertFromRwf(subtotalRwf);
  const displayDiscount = convertFromRwf(discount);
  const displayShipping = convertFromRwf(shipping);
  const displayTotal = convertFromRwf(totalRwf);

  const setField = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => {
      if (!e[key]) return e;
      const next = { ...e };
      delete next[key];
      return next;
    });
    setFormError('');
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (!token) return;
      const { response, data } = await apiFetch('/addresses', { headers: authHeaders(token) });
      if (response.ok) {
        const list = Array.isArray(data) ? data : data?.addresses || [];
        setAddresses(list);
        if (list[0]) {
          const a = list[0];
          setForm((f) => ({
            ...f,
            firstName: a.first_name || f.firstName,
            lastName: a.last_name || f.lastName,
            email: a.email || f.email,
            phone: a.phone || f.phone,
            address: a.street_address || f.address,
            city: a.city || f.city,
            state: a.province || f.state,
            country: a.country || f.country,
            postalCode: a.zip_code || f.postalCode,
          }));
        }
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  // Delivery fee quote when country changes
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const country = encodeURIComponent(form.country || 'Rwanda');
        const { response, data } = await apiFetch(
          `/delivery-fees/quote?country=${country}&subtotal=${subtotalRwf}`
        );
        if (!cancelled && response.ok) {
          setShipping(Number(data?.fee ?? data?.delivery_fee ?? data?.amount ?? 0));
        }
      } catch {
        if (!cancelled) setShipping(0);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [form.country, subtotalRwf]);

  const validateForm = () => {
    const next = {};
    for (const key of REQUIRED_FIELDS) {
      if (isBlank(form[key])) next[key] = `${FIELD_LABELS[key]} is required`;
    }
    if (!isBlank(form.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(form.email).trim())) {
      next.email = 'Enter a valid email address';
    }
    if (!isBlank(form.phone) && String(form.phone).replace(/\D/g, '').length < 8) {
      next.phone = 'Enter a valid phone number';
    }

    setErrors(next);
    if (Object.keys(next).length) {
      const missing = Object.keys(next).map((k) => FIELD_LABELS[k] || k);
      setFormError(`Please fill in: ${missing.join(', ')}`);
      scrollRef.current?.scrollTo?.({ y: 0, animated: true });
      return false;
    }
    setFormError('');
    return true;
  };

  const applyCoupon = async () => {
    const code = coupon.trim();
    if (!code) {
      setDiscount(0);
      return;
    }
    try {
      const { response, data } = await apiFetch('/coupons/validate', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ code, subtotal: subtotalRwf }),
      });
      if (!response.ok || data?.success === false) {
        setDiscount(0);
        showAlert('Coupon', data?.message || data?.error || 'Invalid coupon');
        return;
      }
      const info = data?.data || data;
      let amount = Number(info?.discount || info?.amount || 0);
      if (!amount && info?.type === 'percent') {
        amount = (subtotalRwf * Number(info.value || 0)) / 100;
        if (info.maxDiscount) amount = Math.min(amount, Number(info.maxDiscount));
      } else if (!amount && info?.type === 'fixed') {
        amount = Number(info.value || 0);
      }
      setDiscount(Math.max(0, amount));
      showAlert('Coupon', `Applied — ${formatMoney(convertFromRwf(amount), currency)} off`);
    } catch (e) {
      setDiscount(0);
      showAlert('Coupon', e.message || 'Could not validate coupon');
    }
  };

  const buildCartData = () => {
    const normalizedItems = cartLines.map((item) => {
      const price = productPrice(item) || Number(item.price) || 0;
      const quantity = Number(item.quantity || 1);
      const name = item.title || item.name || item.product_name || 'Product';
      const id = item.productId || item.id || item.product_id;
      return {
        id,
        product_id: id,
        name,
        product_name: name,
        description: item.details || item.description || '',
        price,
        unit_price: price,
        total: price * quantity,
        total_price: price * quantity,
        quantity,
        image: item.imageUrl || item.image || item.frontimage || '',
        product_image: item.imageUrl || item.image || item.frontimage || '',
        material: item.material || '',
        size: item.size || '',
        washable: item.washable !== false,
        type: item.type || 'product',
      };
    });

    return {
      items: normalizedItems,
      itemCount: normalizedItems.reduce((n, i) => n + i.quantity, 0),
      subtotal: subtotalRwf,
      total: Math.max(0, subtotalRwf - discount),
      discount,
      shipping,
      currency,
    };
  };

  const goToPayment = () => {
    if (!isAuthenticated || !token) {
      showAlert('Login required', 'Please log in to place an order.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log in', onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }
    if (!cartLines.length) {
      showAlert('Checkout', 'Your cart is empty.');
      return;
    }
    if (!validateForm()) return;

    const preparedForm = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      phone: normalizeRwPhone(form.phone) || form.phone.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      country: form.country.trim(),
      postalCode: form.postalCode.trim(),
      sameAddress: true,
    };

    navigation.navigate('ChoosePayment', {
      formData: preparedForm,
      cartData: buildCartData(),
      fromCart: !galleryItem,
      galleryItem: galleryItem || null,
    });
  };

  if (loading) {
    return (
      <Screen showTabs>
        <ScreenLoader />
      </Screen>
    );
  }

  return (
    <Screen showTabs>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ padding: 16, paddingBottom: 140 }}
        keyboardShouldPersistTaps="handled"
      >
        {formError ? (
          <View className="mb-4 rounded-2xl border border-danger/40 bg-red-50 px-4 py-3">
            <Text className="font-semibold text-danger">{formError}</Text>
          </View>
        ) : null}

        <Text className="mb-1 text-xl font-bold text-navyDeep">Delivery Information</Text>
        <Text className="mb-3 text-xl font-bold text-navyDeep">Payment Details</Text>
        <Text className="mb-3 text-xs text-muted">Fields marked * are required</Text>

        {addresses.length > 0 ? (
          <View className="mb-3">
            <Text className="mb-2 text-sm font-semibold text-navy">Saved addresses</Text>
            {addresses.slice(0, 3).map((a) => (
              <Pressable
                key={a.id}
                onPress={() =>
                  setForm({
                    firstName: a.first_name || '',
                    lastName: a.last_name || '',
                    email: a.email || form.email,
                    phone: a.phone || '',
                    address: a.street_address || '',
                    city: a.city || '',
                    state: a.province || '',
                    country: a.country || 'Rwanda',
                    postalCode: a.zip_code || '',
                  })
                }
                className="mb-2 rounded-2xl border border-[#333B8A]/15 bg-white px-3 py-3"
              >
                <Text className="font-semibold text-primary">
                  {a.first_name} {a.last_name}
                </Text>
                <Text className="text-xs text-muted">
                  {a.street_address}, {a.city}, {a.country}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <Input
          label={FIELD_LABELS.firstName}
          required
          error={errors.firstName}
          value={form.firstName}
          onChangeText={(v) => setField('firstName', v)}
          autoCapitalize="words"
        />
        <Input
          label={FIELD_LABELS.lastName}
          required
          error={errors.lastName}
          value={form.lastName}
          onChangeText={(v) => setField('lastName', v)}
          autoCapitalize="words"
        />
        <Input
          label={FIELD_LABELS.email}
          required
          error={errors.email}
          value={form.email}
          onChangeText={(v) => setField('email', v)}
          keyboardType="email-address"
        />
        <Input
          label={FIELD_LABELS.phone}
          error={errors.phone}
          value={form.phone}
          onChangeText={(v) => setField('phone', v)}
          keyboardType="phone-pad"
          placeholder="0781234567"
        />
        <Input
          label={FIELD_LABELS.address}
          required
          error={errors.address}
          value={form.address}
          onChangeText={(v) => setField('address', v)}
          autoCapitalize="words"
        />
        <Input
          label={FIELD_LABELS.city}
          required
          error={errors.city}
          value={form.city}
          onChangeText={(v) => setField('city', v)}
          autoCapitalize="words"
        />
        <Input
          label={FIELD_LABELS.state}
          required
          error={errors.state}
          value={form.state}
          onChangeText={(v) => setField('state', v)}
          autoCapitalize="words"
        />
        <Input
          label={FIELD_LABELS.country}
          required
          error={errors.country}
          value={form.country}
          onChangeText={(v) => setField('country', v)}
          autoCapitalize="words"
        />
        <Input
          label={FIELD_LABELS.postalCode}
          required
          error={errors.postalCode}
          value={form.postalCode}
          onChangeText={(v) => setField('postalCode', v)}
        />

        <Text className="mb-2 mt-2 text-lg font-bold text-navyDeep">Have a coupon?</Text>
        <View className="mb-3 flex-row items-end gap-2">
          <View className="flex-1">
            <Input
              label="Code"
              value={coupon}
              onChangeText={setCoupon}
              autoCapitalize="characters"
              placeholder="Enter coupon code"
              className="mb-0"
            />
          </View>
          <Button title="Apply" className="mb-3 px-4" onPress={applyCoupon} />
        </View>

        <View className="rounded-[24px] border border-[#333B8A]/10 bg-white p-4">
          <Text className="mb-3 font-bold text-primary">
            {cartLines.length} item{cartLines.length === 1 ? '' : 's'}
          </Text>
          {cartLines.map((item) => (
            <View key={String(item.productId || item.id)} className="mb-2 flex-row justify-between">
              <Text className="mr-2 flex-1 text-sm text-navyDeep" numberOfLines={1}>
                {item.title || item.name} × {item.quantity || 1}
              </Text>
              <Text className="text-sm font-semibold text-navy">
                {formatMoney(
                  convertFromRwf((productPrice(item) || Number(item.price) || 0) * (item.quantity || 1)),
                  currency
                )}
              </Text>
            </View>
          ))}
          <View className="my-2 h-px bg-border" />
          <View className="mb-1 flex-row justify-between">
            <Text className="text-muted">{t('subtotal')}</Text>
            <Text className="text-primary">{formatMoney(displaySubtotal, currency)}</Text>
          </View>
          {discount > 0 ? (
            <View className="mb-1 flex-row justify-between">
              <Text className="text-muted">Discount</Text>
              <Text className="text-success">-{formatMoney(displayDiscount, currency)}</Text>
            </View>
          ) : null}
          <View className="mb-1 flex-row justify-between">
            <Text className="text-muted">{t('shipping')}</Text>
            <Text className="text-primary">{formatMoney(displayShipping, currency)}</Text>
          </View>
          <View className="mt-2 flex-row justify-between">
            <Text className="text-lg font-bold text-primary">{t('total')}</Text>
            <Text className="text-lg font-bold text-navy">{formatMoney(displayTotal, currency)}</Text>
          </View>
        </View>
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 border-t border-border bg-cream px-4 py-4">
        <Button
          title="PROCEED TO PAY"
          onPress={goToPayment}
          disabled={!cartLines.length}
        />
        <Text className="mt-2 text-center text-[11px] text-muted">
          Next: choose Card or Mobile Money via XentriPay
        </Text>
      </View>
    </Screen>
  );
}
