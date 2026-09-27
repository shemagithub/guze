import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import Button from '../components/Button';
import { galleryImageUrl } from '../config/api';
import { formatMoney } from '../utils/format';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme/colors';
import { showAlert } from '../contexts/AlertContext';

const DEFAULT_SIZES = [
  { id: 'standard', label: 'Standard', price_rwf: 50000 },
  { id: 'medium', label: 'Medium', price_rwf: 75000 },
  { id: 'large', label: 'Large', price_rwf: 140000 },
  { id: 'xlarge', label: 'Extra large', price_rwf: 180000 },
];

function resolvePrintConfig(artwork) {
  const config = artwork?.print_config;
  const raw = config?.sizes || artwork?.print_sizes || DEFAULT_SIZES;
  const sizes = (Array.isArray(raw) ? raw : DEFAULT_SIZES)
    .map((row, i) => ({
      id: String(row.id || `size-${i + 1}`),
      label: row.label || `Size ${i + 1}`,
      price_rwf: Math.max(0, Number(row.price_rwf ?? row.price) || 0),
      enabled: row.enabled !== false && row.enabled !== 'false',
    }))
    .filter((row) => row.enabled);

  return {
    available: config?.available ?? artwork?.print_available ?? true,
    disclaimer:
      config?.disclaimer ||
      artwork?.print_disclaimer ||
      "Please understand that you're buying a copy of the artwork, not the original painting.",
    framedExtraRwf: Math.max(
      0,
      Number(config?.framed_extra_rwf ?? artwork?.print_framed_extra_rwf) || 40000
    ),
    canvasExtraRwf: Math.max(
      0,
      Number(config?.canvas_extra_rwf ?? artwork?.print_canvas_extra_rwf) || 80000
    ),
    sizes: sizes.length ? sizes : DEFAULT_SIZES,
  };
}

export default function PrintScreen({ route, navigation }) {
  const item = route.params?.item;
  const { isAuthenticated } = useAuth();
  const { currency, convertFromRwf } = useApp();
  const printConfig = useMemo(() => resolvePrintConfig(item), [item]);
  const [sizeId, setSizeId] = useState(printConfig.sizes[0]?.id || 'standard');
  const [framed, setFramed] = useState(false);
  const [canvas, setCanvas] = useState(false);

  useEffect(() => {
    if (!item) navigation.goBack();
  }, [item, navigation]);

  useEffect(() => {
    if (!printConfig.sizes.some((s) => s.id === sizeId)) {
      setSizeId(printConfig.sizes[0]?.id);
    }
  }, [printConfig.sizes, sizeId]);

  if (!item) return null;

  const selected = printConfig.sizes.find((s) => s.id === sizeId) || printConfig.sizes[0];
  const totalRwf =
    (Number(selected?.price_rwf) || 0) +
    (framed ? printConfig.framedExtraRwf : 0) +
    (canvas ? printConfig.canvasExtraRwf : 0);
  const imageUri = galleryImageUrl(item.frontimage);
  const title = item.title || item.name || 'Artwork';

  const orderNow = () => {
    if (!isAuthenticated) {
      showAlert('Login required', 'Please log in to order a print.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log in', onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }
    const options = [
      `Print size: ${selected.label}`,
      framed ? 'Framed' : null,
      canvas ? 'Canvas' : null,
    ]
      .filter(Boolean)
      .join(', ');

    navigation.navigate('Checkout', {
      galleryItem: {
        ...item,
        title: `${title} — Print copy`,
        name: `${title} — Print copy`,
        price: totalRwf,
        description: options,
        isPrintOrder: true,
      },
    });
  };

  return (
    <Screen showTabs>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <Pressable
          onPress={() => navigation.goBack()}
          className="mb-4 h-9 w-9 items-center justify-center rounded-full border border-navy bg-white"
        >
          <Ionicons name="arrow-back" size={18} color={colors.navyDeep} />
        </Pressable>

        <View className="overflow-hidden rounded-2xl bg-white p-4">
          <View className="mb-4 aspect-square overflow-hidden rounded-xl bg-peach">
            {imageUri ? (
              <Image
                source={{ uri: imageUri }}
                style={{ width: '100%', height: '100%' }}
                contentFit="cover"
              />
            ) : null}
          </View>

          <Text className="mb-3 text-2xl font-bold text-navyDeep">{title}</Text>
          <Text className="mb-1 text-sm text-gray-700">{printConfig.disclaimer}</Text>
          <Text className="mb-5 text-sm text-gray-500">Shipping calculated at checkout.</Text>

          <Text className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
            Print size
          </Text>
          <View className="mb-5 flex-row flex-wrap gap-2">
            {printConfig.sizes.map((size) => {
              const active = size.id === sizeId;
              return (
                <Pressable
                  key={size.id}
                  onPress={() => setSizeId(size.id)}
                  className={`min-w-[46%] flex-1 rounded-xl border-2 px-2 py-3 ${
                    active ? 'border-navyDeep bg-navyDeep/10' : 'border-gray-200'
                  }`}
                >
                  <Text
                    className={`text-center text-base font-bold ${
                      active ? 'text-navyDeep' : 'text-gray-800'
                    }`}
                  >
                    {formatMoney(convertFromRwf(size.price_rwf), currency)}
                  </Text>
                  <Text className="mt-1 text-center text-xs text-gray-500">{size.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={() => setFramed((v) => !v)}
            className="mb-3 flex-row items-center"
          >
            <View
              className={`mr-3 h-5 w-5 items-center justify-center rounded border-2 ${
                framed ? 'border-navyDeep bg-navyDeep' : 'border-gray-400'
              }`}
            >
              {framed ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}
            </View>
            <Text className="text-sm text-gray-800">
              Framed (+ {formatMoney(convertFromRwf(printConfig.framedExtraRwf), currency)})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setCanvas((v) => !v)}
            className="mb-6 flex-row items-center"
          >
            <View
              className={`mr-3 h-5 w-5 items-center justify-center rounded border-2 ${
                canvas ? 'border-navyDeep bg-navyDeep' : 'border-gray-400'
              }`}
            >
              {canvas ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}
            </View>
            <Text className="text-sm text-gray-800">
              Canvas (+ {formatMoney(convertFromRwf(printConfig.canvasExtraRwf), currency)})
            </Text>
          </Pressable>

          <View className="mb-4">
            <Text className="text-xs text-gray-500">Total</Text>
            <Text className="text-3xl font-bold text-navyDeep">
              {formatMoney(convertFromRwf(totalRwf), currency)}
            </Text>
          </View>

          <Button title="ORDER NOW" onPress={orderNow} />
        </View>
      </ScrollView>
    </Screen>
  );
}
