import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Screen from '../components/Screen';
import Input from '../components/Input';
import Button from '../components/Button';
import { apiFetch, authHeaders } from '../utils/apiClient';
import { useAuth } from '../contexts/AuthContext';
import { useApp } from '../contexts/AppContext';
import { showAlert } from '../contexts/AlertContext';

const SERVICES = ['PaintGuze', 'GuzeDance', 'Studio Session', 'GuzeQuill'];

export default function BookScreen({ route }) {
  const { token, isAuthenticated, user } = useAuth();
  const { t } = useApp();
  const [busy, setBusy] = useState(false);
  const fromDetails = route?.params?.serviceDetails?.service || route?.params?.service;
  const initialService = SERVICES.includes(fromDetails) ? fromDetails : SERVICES[0];
  const [form, setForm] = useState({
    first_name: user?.name?.split?.(' ')?.[0] || '',
    last_name: user?.name?.split?.(' ')?.slice(1).join(' ') || '',
    email: user?.email || '',
    phone: user?.phone || '',
    service: initialService,
    booking_date: '',
    booking_time: '10:00',
    number_of_people: '1',
    notes: route?.params?.serviceDetails?.defaultDescription || '',
  });

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setBusy(true);
    try {
      const payload = {
        ...form,
        number_of_people: parseInt(form.number_of_people, 10) || 1,
      };
      const { response, data } = await apiFetch('/bookings', {
        method: 'POST',
        headers: isAuthenticated ? authHeaders(token) : {},
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(data?.error || 'Booking failed');
      showAlert('Booked', 'Your session request was sent. We will confirm by email.');
    } catch (e) {
      showAlert('Booking', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen showTabs>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text className="mb-3 text-muted">PaintGuze · GuzeDance · GuzeQuill · International guests welcome</Text>
        {SERVICES.map((s) => (
          <Button
            key={s}
            title={s}
            variant={form.service === s ? 'primary' : 'outline'}
            className="mb-2"
            onPress={() => setField('service', s)}
          />
        ))}
        <Input label="First name" value={form.first_name} onChangeText={(v) => setField('first_name', v)} autoCapitalize="words" />
        <Input label="Last name" value={form.last_name} onChangeText={(v) => setField('last_name', v)} autoCapitalize="words" />
        <Input label={t('email')} value={form.email} onChangeText={(v) => setField('email', v)} keyboardType="email-address" />
        <Input label={t('phone')} value={form.phone} onChangeText={(v) => setField('phone', v)} keyboardType="phone-pad" />
        <Input label="Date (YYYY-MM-DD)" value={form.booking_date} onChangeText={(v) => setField('booking_date', v)} />
        <Input label="Time (HH:MM)" value={form.booking_time} onChangeText={(v) => setField('booking_time', v)} />
        <Input label="People" value={form.number_of_people} onChangeText={(v) => setField('number_of_people', v)} keyboardType="number-pad" />
        <Input label="Notes" value={form.notes} onChangeText={(v) => setField('notes', v)} multiline />
        <Button title="Request booking" onPress={submit} loading={busy} className="mt-2" />
      </ScrollView>
    </Screen>
  );
}
