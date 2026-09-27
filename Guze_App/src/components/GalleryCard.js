import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { galleryImageUrl } from '../config/api';
import { formatMoney } from '../utils/format';
import { useApp } from '../contexts/AppContext';

export default function GalleryCard({ item, onPress }) {
  const { currency, convertFromRwf } = useApp();
  const price = convertFromRwf(Number(item.price) || 0);

  return (
    <Pressable onPress={onPress} className="mb-4 w-[48%] overflow-hidden rounded-3xl bg-white">
      <View className="aspect-square bg-peach">
        <Image
          source={{ uri: galleryImageUrl(item.frontimage) }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          transition={200}
        />
      </View>
      <View className="p-3">
        <Text numberOfLines={2} className="text-sm font-semibold text-navyDeep">
          {item.title || item.name || 'Artwork'}
        </Text>
        {item.price != null ? (
          <Text className="mt-1 text-base font-bold text-navy">{formatMoney(price, currency)}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}
