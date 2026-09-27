import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import Input from '../components/Input';
import Button from '../components/Button';
import { apiFetch, authHeaders } from '../utils/apiClient';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme/colors';
import { showAlert } from '../contexts/AlertContext';

const SHOE_OPTIONS = [
  {
    value: 'company',
    title: 'Use GUZE shoes',
    description: 'We provide the base pair for your custom design.',
  },
  {
    value: 'own',
    title: 'Use my own shoes',
    description: 'You bring or send your own pair — upload a clear photo below.',
  },
];

/**
 * Custom order form matching guze_project CustomOrder screenshots.
 */
export default function CustomOrderScreen({ navigation }) {
  const { token, isAuthenticated, user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [shoeOption, setShoeOption] = useState('company');
  const [form, setForm] = useState({
    names: '',
    email: '',
    phone: '',
    idea: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      names: prev.names || user?.name || user?.Name || '',
      email: prev.email || user?.email || user?.Email || '',
      phone: prev.phone || user?.phone || user?.Phone || '',
    }));
  }, [user]);

  const statusNote = useMemo(() => {
    if (shoeOption === 'company') {
      return 'GUZE will supply the base shoes for your custom design. No shoe photo needed.';
    }
    return 'You bring or send your own pair — upload a clear photo below.';
  }, [shoeOption]);

  const validate = () => {
    const errors = {};
    if (!String(form.names).trim()) errors.names = 'Please enter your name.';
    if (!String(form.email).trim()) errors.email = 'Please enter your email.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(form.email).trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    const digits = String(form.phone || '').replace(/\D/g, '');
    if (!digits) errors.phone = 'Please enter your phone number.';
    else if (digits.length < 9) errors.phone = 'Please enter a valid phone number.';
    if (!String(form.idea).trim()) errors.idea = 'Please describe your custom order idea.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const submit = async () => {
    if (!validate()) {
      showAlert('Custom order', 'Please fill in all required fields.');
      return;
    }
    setBusy(true);
    try {
      const phoneDigits = String(form.phone).replace(/\D/g, '').replace(/^250/, '').replace(/^0/, '');
      const { response, data } = await apiFetch('/custom-orders', {
        method: 'POST',
        headers: isAuthenticated ? authHeaders(token) : {},
        body: JSON.stringify({
          name: form.names.trim(),
          names: form.names.trim(),
          email: form.email.trim(),
          phone: phoneDigits ? `+250${phoneDigits}` : '',
          description: form.idea.trim(),
          idea: form.idea.trim(),
          shoe_option: shoeOption,
          shoe_source: shoeOption === 'own' ? 'customer_shoes' : 'guze_supply',
        }),
      });
      if (!response.ok) throw new Error(data?.error || data?.message || 'Failed to submit');
      showAlert('Submitted', 'We will review your custom order and send a quote.', [
        { text: 'OK', onPress: () => navigation.navigate('MainTabs', { screen: 'StoreTab' }) },
      ]);
    } catch (e) {
      showAlert('Custom order', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen showTabs>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
        <Text className="mb-5 text-3xl font-bold text-black">Custom order</Text>

        <Input
          label="Names"
          required
          error={fieldErrors.names}
          value={form.names}
          onChangeText={(v) => setForm({ ...form, names: v })}
          autoCapitalize="words"
          placeholder="Your full name"
        />
        <Input
          label="Email"
          required
          error={fieldErrors.email}
          value={form.email}
          onChangeText={(v) => setForm({ ...form, email: v })}
          keyboardType="email-address"
          placeholder="you@email.com"
        />

        <Text className="mb-1.5 text-sm font-semibold text-primary">
          Phone <Text className="text-danger">*</Text>
        </Text>
        <View className="mb-3 flex-row gap-2">
          <View className="w-[110px] justify-center rounded-2xl border border-[#333B8A]/15 bg-creamSoft px-3 py-3.5">
            <Text className="font-semibold text-primary">🇷🇼 +250</Text>
          </View>
          <View className="flex-1">
            <TextInput
              value={form.phone}
              onChangeText={(v) => setForm({ ...form, phone: v })}
              keyboardType="phone-pad"
              placeholder="+250 788…*"
              placeholderTextColor={colors.muted}
              className={`rounded-2xl border px-4 py-3.5 text-base text-primary ${
                fieldErrors.phone ? 'border-danger bg-red-50' : 'border-[#333B8A]/15 bg-creamSoft'
              }`}
            />
          </View>
        </View>
        {fieldErrors.phone ? (
          <Text className="-mt-2 mb-3 text-xs font-medium text-danger">{fieldErrors.phone}</Text>
        ) : null}

        <Text className="mb-2 text-sm font-semibold text-primary">
          Shoes for this custom order <Text className="text-danger">*</Text>
        </Text>
        {SHOE_OPTIONS.map((opt) => {
          const active = shoeOption === opt.value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => setShoeOption(opt.value)}
              className={`mb-2 rounded-2xl border p-4 ${
                active ? 'border-navy bg-white' : 'border-transparent bg-creamSoft'
              }`}
            >
              <Text className="font-bold text-navyDeep">{opt.title}</Text>
              <Text className="mt-1 text-sm text-muted">{opt.description}</Text>
            </Pressable>
          );
        })}
        <View className="mb-4 rounded-xl bg-[#F3F4F6] px-3 py-2.5">
          <Text className="text-sm text-[#4B5563]">{statusNote}</Text>
        </View>

        <Text className="mb-2 font-semibold text-[#4B5563]">Reference Images (optional)</Text>
        <View className="mb-5 items-center rounded-2xl border border-dashed border-[#9CA3AF] bg-white px-4 py-8">
          <Ionicons name="cloud-upload-outline" size={40} color="#9CA3AF" />
          <Pressable
            onPress={() =>
              showAlert(
                'Upload',
                'You can submit your idea now. Photo upload will attach in the next update — or email photos to info@guzekustomz.com after submitting.'
              )
            }
            className="mt-3 rounded-full bg-navy px-5 py-2.5"
          >
            <Text className="font-bold text-white">Upload image</Text>
          </Pressable>
          <Text className="mt-2 text-center text-xs text-muted">
            Optional — add photos to help us understand your design.
          </Text>
        </View>

        <Text className="mb-2 text-sm font-semibold text-primary">
          Tell us your idea <Text className="text-danger">*</Text>
        </Text>
        <TextInput
          value={form.idea}
          onChangeText={(v) => setForm({ ...form, idea: v })}
          multiline
          placeholder="Tell us your idea, and/or important notes to consider while bringing your idea to life."
          placeholderTextColor={colors.muted}
          className={`mb-1 rounded-2xl border px-4 py-3.5 text-base text-primary ${
            fieldErrors.idea ? 'border-danger bg-red-50' : 'border-[#333B8A]/15 bg-creamSoft'
          }`}
          style={{ minHeight: 120, textAlignVertical: 'top' }}
        />
        {fieldErrors.idea ? (
          <Text className="mb-3 text-xs font-medium text-danger">{fieldErrors.idea}</Text>
        ) : (
          <View className="mb-3" />
        )}

        <Button title="Create My Order" onPress={submit} loading={busy} />
      </ScrollView>
    </Screen>
  );
}
