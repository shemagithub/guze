import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import Button from './Button';
import { useApp } from '../contexts/AppContext';

export function ScreenLoader() {
  const { t } = useApp();
  return (
    <View className="flex-1 items-center justify-center bg-cream">
      <ActivityIndicator size="large" color={colors.navy} />
      <Text className="mt-3 text-muted">{t('loading')}</Text>
    </View>
  );
}

export function EmptyState({ title, message, actionLabel, onAction }) {
  return (
    <View className="flex-1 items-center justify-center bg-cream px-8">
      <Text className="mb-2 text-center text-xl font-bold text-navyDeep">{title}</Text>
      {message ? (
        <Text className="mb-4 text-center text-base text-muted">{message}</Text>
      ) : (
        <View className="mb-4" />
      )}
      {actionLabel && onAction ? <Button title={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

export function ErrorState({ message, onRetry }) {
  const { t } = useApp();
  return (
    <View className="flex-1 items-center justify-center bg-cream px-8">
      <Text className="mb-4 text-center text-base text-danger">{message || t('errorGeneric')}</Text>
      {onRetry ? <Button title={t('retry')} onPress={onRetry} variant="outline" /> : null}
    </View>
  );
}
