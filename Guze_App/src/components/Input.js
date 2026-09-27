import React from 'react';
import { TextInput, Text, View } from 'react-native';
import { colors } from '../theme/colors';

export default function Input({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  autoCapitalize = 'none',
  multiline,
  error,
  required,
  className = '',
}) {
  return (
    <View className={`mb-3 ${className}`}>
      {label ? (
        <Text className={`mb-1.5 text-sm font-semibold ${error ? 'text-danger' : 'text-primary'}`}>
          {label}
          {required ? ' *' : ''}
        </Text>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        multiline={multiline}
        className={`rounded-2xl border px-4 py-3.5 text-base text-primary ${
          error ? 'border-danger bg-red-50' : 'border-[#333B8A]/15 bg-creamSoft'
        }`}
        style={{ minHeight: multiline ? 100 : undefined, textAlignVertical: multiline ? 'top' : 'center' }}
      />
      {error ? <Text className="mt-1 text-xs font-medium text-danger">{error}</Text> : null}
    </View>
  );
}
