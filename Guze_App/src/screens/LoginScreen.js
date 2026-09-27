import React, { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Screen from '../components/Screen';
import Input from '../components/Input';
import Button from '../components/Button';
import { useAuth } from '../contexts/AuthContext';
import { useApp } from '../contexts/AppContext';
import { colors } from '../theme/colors';
import { showAlert } from '../contexts/AlertContext';

const logo = require('../../assets/brand/img-guze-menu-logo.png');

export default function LoginScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const { t } = useApp();
  const [tab, setTab] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    setLoading(true);
    try {
      const data = await login(email.trim(), password);
      if (data?.needsVerification) {
        navigation.replace('VerifyEmail', { email: email.trim() });
        return;
      }
      navigation.replace('MainTabs');
    } catch (e) {
      if (e?.data?.needsVerification) {
        navigation.navigate('VerifyEmail', { email: email.trim() });
        return;
      }
      showAlert('Login', e.message || t('errorGeneric'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen hideHeader showChat={false}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView
          contentContainerStyle={{ padding: 24, paddingTop: insets.top + 12, paddingBottom: 60 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="mb-6 items-center pt-6">
            <Image source={logo} style={{ width: 120, height: 48 }} resizeMode="contain" />
            <Text className="mt-4 text-2xl font-bold text-black">Welcome to Guze</Text>
          </View>

          <View className="mb-6 flex-row border-b border-[#ddd]">
            {['login', 'register'].map((key) => (
              <Pressable
                key={key}
                onPress={() => {
                  setTab(key);
                  if (key === 'register') navigation.replace('Register');
                }}
                className="mr-6 pb-2"
              >
                <Text className={`text-base ${tab === key ? 'font-bold text-black' : 'text-muted'}`}>
                  {key === 'login' ? 'Login' : 'Create account'}
                </Text>
                {tab === key ? <View className="absolute bottom-0 left-0 right-0 h-[3px] bg-black" /> : null}
              </Pressable>
            ))}
          </View>

          <Input
            label={t('email')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            placeholder="Email"
          />
          <View className="relative mb-3">
            <Input
              label={t('password')}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPass}
              placeholder="Password"
              className="mb-0"
            />
            <Pressable
              onPress={() => setShowPass((v) => !v)}
              className="absolute bottom-3.5 right-3 p-2"
            >
              <Ionicons name={showPass ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.muted} />
            </Pressable>
          </View>

          <Button title="Login" onPress={onSubmit} loading={loading} className="mt-4" />
          <Pressable onPress={() => navigation.navigate('ForgotPassword')} className="mt-5 items-center">
            <Text className="font-medium text-navy">I forgot my password</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
