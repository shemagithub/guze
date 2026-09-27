import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import Screen from '../components/Screen';
import Input from '../components/Input';
import Button from '../components/Button';
import { EmptyState, ScreenLoader } from '../components/States';
import { apiFetch, authHeaders } from '../utils/apiClient';
import { useAuth } from '../contexts/AuthContext';
import { useApp } from '../contexts/AppContext';
import { showAlert } from '../contexts/AlertContext';

export default function AddressesScreen() {
  const { token } = useAuth();
  const { t } = useApp();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    street_address: '',
    city: '',
    province: '',
    country: 'Rwanda',
    zip_code: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { response, data } = await apiFetch('/addresses', { headers: authHeaders(token) });
      if (response.ok) setAddresses(Array.isArray(data) ? data : data?.addresses || []);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setBusy(true);
    try {
      const { response, data } = await apiFetch('/addresses', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(form),
      });
      if (!response.ok) throw new Error(data?.error || 'Failed to save');
      setShowForm(false);
      await load();
    } catch (e) {
      showAlert('Address', e.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    await apiFetch(`/addresses/${id}`, { method: 'DELETE', headers: authHeaders(token) });
    await load();
  };

  if (loading) return <ScreenLoader />;

  return (
    <Screen showTabs>
      {showForm ? (
        <View className="px-4 pt-3">
          {Object.keys(form).map((key) => (
            <Input
              key={key}
              label={key.replace(/_/g, ' ')}
              value={form[key]}
              onChangeText={(v) => setForm((f) => ({ ...f, [key]: v }))}
              autoCapitalize="words"
            />
          ))}
          <Button title={t('save')} onPress={save} loading={busy} />
          <Button title={t('cancel')} variant="outline" className="mt-2" onPress={() => setShowForm(false)} />
        </View>
      ) : (
        <>
          <View className="px-4 pt-3">
            <Button title="Add address" onPress={() => setShowForm(true)} />
          </View>
          {!addresses.length ? (
            <EmptyState title="No addresses saved" />
          ) : (
            <FlatList
              data={addresses}
              keyExtractor={(item) => String(item.id)}
              contentContainerStyle={{ padding: 16 }}
              renderItem={({ item }) => (
                <View className="mb-3 rounded-3xl bg-white p-4">
                  <Text className="font-bold text-navyDeep">
                    {item.first_name} {item.last_name}
                  </Text>
                  <Text className="mt-1 text-muted">
                    {item.street_address}, {item.city}, {item.country}
                  </Text>
                  <Pressable onPress={() => remove(item.id)} className="mt-3">
                    <Text className="font-semibold text-danger">{t('remove')}</Text>
                  </Pressable>
                </View>
              )}
            />
          )}
        </>
      )}
    </Screen>
  );
}
