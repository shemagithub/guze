import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import { apiFetch } from '../utils/apiClient';
import { colors } from '../theme/colors';

function stripHtml(html) {
  return String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export default function HelpScreen({ navigation }) {
  const [intro, setIntro] = useState('');
  const [faqs, setFaqs] = useState([]);
  const [expanded, setExpanded] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { response, data } = await apiFetch('/help-center/public');
      if (!response.ok) throw new Error(data?.message || 'Failed to load help center');
      const payload = data?.data || data || {};
      const introBlock = payload.introduction;
      setIntro(
        introBlock
          ? stripHtml(introBlock.content || introBlock.body || '')
          : 'Find answers about orders, payments, custom shoes, and delivery.'
      );
      const list = Array.isArray(payload.faqs)
        ? payload.faqs
        : Array.isArray(payload)
          ? payload
          : payload.articles || [];
      setFaqs(list);
    } catch (e) {
      setError(e.message || 'Failed to load');
      setFaqs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Screen showTabs>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <View className="mb-6 items-center rounded-3xl bg-white px-4 py-8">
          <View className="mb-3 h-14 w-14 items-center justify-center rounded-full bg-[#333B8A]/10">
            <Ionicons name="help-circle-outline" size={32} color={colors.navyDeep} />
          </View>
          <Text className="text-2xl font-bold text-navyDeep">Help Center</Text>
          {intro ? (
            <Text className="mt-3 text-center text-sm leading-6 text-gray-600">{intro}</Text>
          ) : null}
        </View>

        {loading ? (
          <View className="items-center py-16">
            <ActivityIndicator size="large" color={colors.navyDeep} />
            <Text className="mt-3 text-sm text-muted">Loading help center...</Text>
          </View>
        ) : error ? (
          <View className="items-center rounded-2xl bg-white px-4 py-10">
            <Text className="mb-3 text-center text-red-600">{error}</Text>
            <Pressable onPress={load} className="rounded-full bg-navyDeep px-5 py-2.5">
              <Text className="font-semibold text-white">Try Again</Text>
            </Pressable>
          </View>
        ) : !faqs.length ? (
          <View className="items-center rounded-2xl bg-white px-4 py-12">
            <Ionicons name="help-circle-outline" size={40} color="#D1D5DB" />
            <Text className="mt-3 font-semibold text-gray-600">No FAQs Available</Text>
            <Text className="mt-1 text-center text-sm text-gray-400">
              We&apos;re adding helpful content. Check back soon!
            </Text>
          </View>
        ) : (
          faqs.map((faq) => {
            const id = faq.id || faq.title;
            const open = !!expanded[id];
            return (
              <View
                key={id}
                className="mb-3 overflow-hidden rounded-2xl border border-gray-200 bg-white"
              >
                <Pressable
                  onPress={() => setExpanded((p) => ({ ...p, [id]: !p[id] }))}
                  className="flex-row items-center px-4 py-4"
                >
                  <Text className="mr-3 flex-1 text-base font-semibold text-navyDeep">
                    {faq.title || faq.question}
                  </Text>
                  <Ionicons
                    name={open ? 'chevron-down' : 'chevron-forward'}
                    size={18}
                    color="#9CA3AF"
                  />
                </Pressable>
                {open ? (
                  <View className="border-t border-gray-100 px-4 pb-4 pt-3">
                    <Text className="text-sm leading-6 text-gray-600">
                      {stripHtml(faq.content || faq.answer || faq.body) || 'No content yet.'}
                    </Text>
                  </View>
                ) : null}
              </View>
            );
          })
        )}

        <View className="mt-6 rounded-3xl bg-[#2563EB] px-5 py-8">
          <Text className="text-center text-xl font-bold text-white">Still Need Help?</Text>
          <Text className="mt-2 text-center text-sm leading-5 text-blue-100">
            Can&apos;t find what you&apos;re looking for? Our support team is here to help.
          </Text>
          <View className="mt-5 gap-3">
            <Pressable
              onPress={() => Linking.openURL('mailto:support@guzekustomz.com')}
              className="items-center rounded-xl bg-white py-3"
            >
              <Text className="font-semibold text-[#2563EB]">Email Support</Text>
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate('Contact')}
              className="items-center rounded-xl border border-white/40 py-3"
            >
              <Text className="font-semibold text-white">Contact Us</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
