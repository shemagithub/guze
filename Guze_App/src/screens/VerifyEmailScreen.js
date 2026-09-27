import React, { useState } from 'react';
import { View } from 'react-native';
import Screen from '../components/Screen';
import Input from '../components/Input';
import Button from '../components/Button';
import { apiFetch } from '../utils/apiClient';
import { useApp } from '../contexts/AppContext';
import { showAlert } from '../contexts/AlertContext';

export default function VerifyEmailScreen({ route, navigation }) {
  const email = route.params?.email || '';
  const { t } = useApp();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const verify = async () => {
    setLoading(true);
    try {
      const { response, data } = await apiFetch('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ email, code }),
      });
      if (!response.ok) throw new Error(data?.error || 'Verification failed');
      showAlert('Verified', 'You can log in now.', [
        { text: 'OK', onPress: () => navigation.replace('Login') },
      ]);
    } catch (e) {
      showAlert('Verify', e.message);
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    try {
      await apiFetch('/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      showAlert('Sent', 'Verification code resent.');
    } catch (e) {
      showAlert('Error', e.message);
    }
  };

  return (
    <Screen showChat={false}>
      <View className="flex-1 px-5">
        <View className="mt-6">
          <Input label="Verification code" value={code} onChangeText={setCode} keyboardType="number-pad" />
          <Button title="Verify" onPress={verify} loading={loading} />
          <Button title="Resend code" variant="outline" className="mt-3" onPress={resend} />
        </View>
      </View>
    </Screen>
  );
}
