import React, { useState } from 'react';
import { View } from 'react-native';
import Screen from '../components/Screen';
import Input from '../components/Input';
import Button from '../components/Button';
import { apiFetch, authHeaders } from '../utils/apiClient';
import { useAuth } from '../contexts/AuthContext';
import { useApp } from '../contexts/AppContext';
import { showAlert } from '../contexts/AlertContext';

export default function ChangePasswordScreen({ navigation }) {
  const { token } = useAuth();
  const { t } = useApp();
  const [currentPassword, setCurrent] = useState('');
  const [newPassword, setNew] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      const { response, data } = await apiFetch('/users/change-password', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!response.ok) throw new Error(data?.error || 'Failed');
      showAlert('Updated', 'Password changed.', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) {
      showAlert('Password', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen showTabs>
      <View className="flex-1 px-4">
        <View className="mt-4">
          <Input label="Current password" value={currentPassword} onChangeText={setCurrent} secureTextEntry />
          <Input label="New password" value={newPassword} onChangeText={setNew} secureTextEntry />
          <Button title={t('save')} onPress={submit} loading={busy} />
        </View>
      </View>
    </Screen>
  );
}
