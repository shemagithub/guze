import React from 'react';
import { Text, View } from 'react-native';
import Screen from '../components/Screen';
import Button from '../components/Button';
import { useApp } from '../contexts/AppContext';

export default function ComingSoonScreen({ navigation }) {
  const { t } = useApp();
  return (
    <Screen showTabs>
      <View className="flex-1 items-center justify-center px-8">
        <Text className="mb-2 text-3xl font-bold text-navyDeep">GuzeMall</Text>
        <Text className="mb-6 text-center text-muted">{t('comingSoon')}</Text>
        <Button title={t('continueShopping')} onPress={() => navigation.navigate('StoreTab')} />
      </View>
    </Screen>
  );
}
