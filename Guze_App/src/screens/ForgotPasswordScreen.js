import React, { useState } from 'react';
import { View } from 'react-native';
import Screen from '../components/Screen';
import Input from '../components/Input';
import Button from '../components/Button';
import { apiFetch } from '../utils/apiClient';
import { useApp } from '../contexts/AppContext';
import { showAlert } from '../contexts/AlertContext';

export default function ForgotPasswordScreen({ navigation }) {
  const { t } = useApp();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const requestCode = async () => {
    setLoading(true);
    try {
      const { response, data } = await apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      if (!response.ok) throw new Error(data?.error || 'Failed to send code');
      setStep(2);
      showAlert('Sent', 'Check your email for a reset code.');
    } catch (e) {
      showAlert('Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  const reset = async () => {
    setLoading(true);
    try {
      const { response, data } = await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), code, password }),
      });
      if (!response.ok) throw new Error(data?.error || 'Reset failed');
      showAlert('Done', 'Password updated.', [
        { text: 'OK', onPress: () => navigation.replace('Login') },
      ]);
    } catch (e) {
      showAlert('Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen showChat={false}>
      <View className="flex-1 px-5">
        <View className="mt-6">
          {step === 1 ? (
            <>
              <Input label={t('email')} value={email} onChangeText={setEmail} keyboardType="email-address" />
              <Button title="Send code" onPress={requestCode} loading={loading} />
            </>
          ) : (
            <>
              <Input label="Code" value={code} onChangeText={setCode} keyboardType="number-pad" />
              <Input label="New password" value={password} onChangeText={setPassword} secureTextEntry />
              <Button title="Reset password" onPress={reset} loading={loading} />
            </>
          )}
        </View>
      </View>
    </Screen>
  );
}
