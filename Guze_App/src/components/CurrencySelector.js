import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, CURRENCY_META } from '../contexts/AppContext';
import { colors } from '../theme/colors';

/**
 * Header currency picker matching guze_project CurrencySelector dropdown.
 */
export default function CurrencySelector({ variant = 'header' }) {
  const insets = useSafeAreaInsets();
  const { currency, setCurrency, currencies, rates, ratesUpdatedAt } = useApp();
  const [open, setOpen] = useState(false);

  const updatedLabel = useMemo(() => {
    if (!ratesUpdatedAt) return '—';
    try {
      return new Date(ratesUpdatedAt).toLocaleTimeString();
    } catch {
      return '—';
    }
  }, [ratesUpdatedAt]);

  const pick = async (code) => {
    await setCurrency(code);
    setOpen(false);
  };

  const trigger =
    variant === 'header' ? (
      <Pressable
        onPress={() => setOpen(true)}
        className="flex-row items-center rounded-lg border-2 border-storeOrange px-2.5 py-1"
      >
        <Text className="text-sm font-bold text-navyDeep">{currency}</Text>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={14}
          color={colors.navyDeep}
          style={{ marginLeft: 2 }}
        />
      </Pressable>
    ) : (
      <Pressable
        onPress={() => setOpen(true)}
        className="flex-row items-center justify-between rounded-2xl border border-[#333B8A]/15 bg-white px-4 py-3"
      >
        <Text className="font-bold text-navyDeep">{currency}</Text>
        <Ionicons name="chevron-down" size={18} color={colors.navyDeep} />
      </Pressable>
    );

  return (
    <>
      {trigger}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable className="flex-1 bg-black/35" onPress={() => setOpen(false)}>
          <View
            style={{ marginTop: insets.top + 52, marginHorizontal: 12 }}
            className="max-h-[70%] overflow-hidden rounded-2xl border border-[#333B8A]/10 bg-white shadow-lg"
          >
            <Pressable onPress={(e) => e.stopPropagation?.()}>
              <View className="border-b border-[#eee] px-4 py-3">
                <Text className="text-base font-bold text-navyDeep">Select currency</Text>
              </View>
              <ScrollView style={{ maxHeight: 420 }}>
                {CURRENCY_META.filter((c) => currencies.includes(c.code)).map((item) => {
                  const selected = currency === item.code;
                  const rate = Number(rates?.[item.code]);
                  const rateLabel =
                    item.code === 'RWF'
                      ? null
                      : Number.isFinite(rate) && rate > 0
                        ? `1 RWF = ${rate < 0.01 ? rate.toFixed(6) : rate.toFixed(4)} ${item.code}`
                        : null;
                  return (
                    <Pressable
                      key={item.code}
                      onPress={() => pick(item.code)}
                      className={`flex-row items-start px-4 py-3 ${
                        selected ? 'bg-cream' : 'bg-white'
                      }`}
                    >
                      <View className="flex-1 pr-2">
                        <View className="flex-row items-center">
                          <Text className="text-base font-bold text-navyDeep">{item.code}</Text>
                          <Text className="ml-2 text-sm text-muted">{item.name}</Text>
                        </View>
                        {item.hint ? (
                          <Text className="mt-0.5 text-xs text-navy/80">{item.hint}</Text>
                        ) : null}
                        {rateLabel ? (
                          <Text className="mt-0.5 text-xs text-muted">{rateLabel}</Text>
                        ) : null}
                      </View>
                      {selected ? (
                        <Ionicons name="checkmark" size={22} color={colors.navy} />
                      ) : null}
                    </Pressable>
                  );
                })}
              </ScrollView>
              <View className="border-t border-[#eee] px-4 py-3">
                <Text className="text-xs text-muted">Base: RWF</Text>
                <Text className="text-xs text-muted">Location: Rwanda</Text>
                <Text className="text-xs text-muted">Updated: {updatedLabel}</Text>
              </View>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}
