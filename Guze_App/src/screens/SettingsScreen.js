import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import Screen from '../components/Screen';
import CurrencySelector from '../components/CurrencySelector';
import { useApp } from '../contexts/AppContext';
import { colors } from '../theme/colors';

export default function SettingsScreen() {
  const { t } = useApp();

  return (
    <Screen showTabs>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text className="mb-2 text-lg font-bold text-navyDeep">{t('currency')}</Text>
        <Text className="mb-3 text-sm text-muted">
          Prices convert from RWF for your region. You can also change currency from the header.
        </Text>
        <CurrencySelector variant="settings" />

        <View className="mt-8 rounded-3xl bg-white p-4">
          <Text className="font-bold text-navyDeep">Backend</Text>
          <Text className="mt-1 text-muted">https://b.guzekustomz.com</Text>
          <Text className="mt-3 text-xs text-muted">Theme color {colors.navy}</Text>
        </View>
      </ScrollView>
    </Screen>
  );
}
