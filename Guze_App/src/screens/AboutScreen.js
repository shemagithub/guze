import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Screen from '../components/Screen';
import { ScreenLoader } from '../components/States';
import { apiFetch } from '../utils/apiClient';
import { useApp } from '../contexts/AppContext';
import { brand } from '../theme/colors';

export default function AboutScreen() {
  const { t } = useApp();
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [basic, team, values] = await Promise.all([
          apiFetch('/company-settings/public/basic'),
          apiFetch('/company-settings/public/team'),
          apiFetch('/company-settings/public/values'),
        ]);
        setInfo({
          basic: basic.data,
          team: team.data?.team || team.data || [],
          values: values.data?.values || values.data || [],
        });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <ScreenLoader />;

  return (
    <Screen showTabs>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text className="text-3xl font-bold text-navyDeep">{brand.name}</Text>
        <Text className="mt-2 text-base text-muted">{info?.basic?.tagline || brand.tagline}</Text>
        <Text className="mt-4 leading-6 text-navyDeep/80">
          {info?.basic?.about || info?.basic?.description ||
            'GUZE Kustomz creates custom art, fashion and design from Kigali — shipping and welcoming clients internationally.'}
        </Text>
        <Text className="mb-2 mt-6 text-lg font-bold text-navyDeep">Values</Text>
        {(Array.isArray(info?.values) ? info.values : []).map((v, i) => (
          <View key={i} className="mb-2 rounded-2xl bg-white p-4">
            <Text className="font-semibold text-navy">{v.title || v.name}</Text>
            <Text className="mt-1 text-muted">{v.description || v.details}</Text>
          </View>
        ))}
        <Text className="mb-2 mt-4 text-lg font-bold text-navyDeep">Team</Text>
        {(Array.isArray(info?.team) ? info.team : []).map((m, i) => (
          <View key={i} className="mb-2 rounded-2xl bg-white p-4">
            <Text className="font-semibold text-navyDeep">{m.name}</Text>
            <Text className="text-muted">{m.role || m.title}</Text>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}
