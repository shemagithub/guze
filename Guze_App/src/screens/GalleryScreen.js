import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import Screen from '../components/Screen';
import ArtworkGalleryBlock from '../components/ArtworkGalleryBlock';
import { ScreenLoader, ErrorState } from '../components/States';
import { apiFetch } from '../utils/apiClient';

export default function GalleryScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { response, data } = await apiFetch('/gallery');
      if (!response.ok) throw new Error(data?.error || 'Failed to load gallery');
      setItems(Array.isArray(data) ? data : data?.items || data?.gallery || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = navigation.addListener('focus', load);
    return unsub;
  }, [navigation, load]);

  if (loading && !items.length) {
    return (
      <Screen>
        <ScreenLoader />
      </Screen>
    );
  }

  if (error && !items.length) {
    return (
      <Screen>
        <ErrorState message={error} onRetry={load} />
      </Screen>
    );
  }

  return (
    <Screen>
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        refreshing={loading}
        onRefresh={load}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 120 }}
        ListHeaderComponent={
          <Text className="mb-5 text-3xl font-bold text-black">Art gallery</Text>
        }
        renderItem={({ item }) => <ArtworkGalleryBlock item={item} />}
        ListEmptyComponent={
          <Text className="mt-10 text-center text-muted">No artworks yet</Text>
        }
      />
    </Screen>
  );
}
