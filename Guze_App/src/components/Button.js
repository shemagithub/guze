import React from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import { colors } from '../theme/colors';

/**
 * Website-style CTAs: rounded-full orange primary, navy outline secondary.
 */
export default function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  className = '',
}) {
  const styles = {
    primary: { bg: 'bg-storeOrange', text: colors.cream },
    navy: { bg: 'bg-navy', text: colors.white },
    gold: { bg: 'bg-accent', text: colors.navyDeep },
    outline: { bg: 'bg-transparent border-2 border-navy', text: colors.navy },
    soft: { bg: 'bg-secondary', text: colors.navyDeep },
  };
  const s = styles[variant] || styles.primary;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      className={`items-center justify-center rounded-full px-6 py-3.5 ${s.bg} ${
        disabled ? 'opacity-50' : ''
      } ${className}`}
    >
      {loading ? (
        <ActivityIndicator color={s.text} />
      ) : (
        <Text style={{ color: s.text }} className="text-base font-bold">
          {title}
        </Text>
      )}
    </Pressable>
  );
}
