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

export default function RegisterScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { register } = useAuth();
  const { t } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [agree, setAgree] = useState(false);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!agree) {
      showAlert('Terms', 'Please agree to the Terms and Conditions.');
      return;
    }
    if (password !== confirm) {
      showAlert('Password', 'Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() ? `+250${String(phone).replace(/\D/g, '').replace(/^250/, '').replace(/^0/, '')}` : '',
        password,
      });
      showAlert('Success', 'Account created. Please verify your email.', [
        { text: 'OK', onPress: () => navigation.replace('VerifyEmail', { email: email.trim() }) },
      ]);
    } catch (e) {
      showAlert('Register', e.message || t('errorGeneric'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen hideHeader showChat={false}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView
          contentContainerStyle={{ padding: 24, paddingTop: insets.top + 12, paddingBottom: 80 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="mb-6 items-center pt-6">
            <Image source={logo} style={{ width: 120, height: 48 }} resizeMode="contain" />
            <Text className="mt-4 text-2xl font-bold text-black">Welcome to Guze</Text>
          </View>

          <View className="mb-6 flex-row border-b border-[#ddd]">
            <Pressable onPress={() => navigation.replace('Login')} className="mr-6 pb-2">
              <Text className="text-base text-muted">Login</Text>
            </Pressable>
            <Pressable className="mr-6 pb-2">
              <Text className="text-base font-bold text-black">Create account</Text>
              <View className="absolute bottom-0 left-0 right-0 h-[3px] bg-black" />
            </Pressable>
          </View>

          <View className="mb-4 items-center">
            <View className="relative h-24 w-24 items-center justify-center rounded-full bg-[#e8e8e8]">
              <Ionicons name="camera" size={32} color={colors.muted} />
              <View className="absolute bottom-0 right-0 h-8 w-8 items-center justify-center rounded-full bg-storeOrange">
                <Ionicons name="camera" size={14} color="#fff" />
              </View>
            </View>
            <Text className="mt-2 text-xs text-muted">Upload a profile picture (optional)</Text>
          </View>

          <Input label="Full Name*" value={name} onChangeText={setName} autoCapitalize="words" placeholder="Full Name*" />
          <Input label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" placeholder="Email*" />
          <View className="mb-3 flex-row gap-2">
            <View className="w-[110px] justify-center rounded-2xl border border-[#333B8A]/15 bg-creamSoft px-3 py-3.5">
              <Text className="font-semibold text-primary">🇷🇼 +250</Text>
            </View>
            <View className="flex-1">
              <Input
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="+250 Phone number*"
                className="mb-0"
              />
            </View>
          </View>
          <View className="relative mb-3">
            <Input
              label="Password*"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPass}
              placeholder="Password*"
              className="mb-0"
            />
            <Pressable onPress={() => setShowPass((v) => !v)} className="absolute bottom-3.5 right-3 p-2">
              <Ionicons name={showPass ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.muted} />
            </Pressable>
          </View>
          <Input
            label="Confirm Password*"
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry={!showPass}
            placeholder="Confirm Password*"
          />

          <Pressable onPress={() => setAgree((v) => !v)} className="mb-4 flex-row items-start">
            <View
              className={`mr-2 mt-0.5 h-5 w-5 items-center justify-center rounded border ${
                agree ? 'border-navy bg-navy' : 'border-[#999]'
              }`}
            >
              {agree ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}
            </View>
            <Text className="flex-1 text-sm text-primary">
              I have read and agree to the{' '}
              <Text className="font-semibold text-navy" onPress={() => navigation.navigate('Terms')}>
                Terms and Conditions
              </Text>{' '}
              <Text className="text-danger">*</Text>
            </Text>
          </Pressable>

          <Button title="Create account" onPress={onSubmit} loading={loading} />
          <Pressable onPress={() => navigation.replace('Login')} className="mt-5 items-center">
            <Text className="text-primary">
              Already have an account? <Text className="font-bold text-navy">Login</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
