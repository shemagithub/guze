import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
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
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const TERMS_FALLBACKS = (name) => [
  {
    id: 'acceptance',
    title: '1. Acceptance of Terms',
    key: 'acceptance_of_terms',
    fallback: `By accessing and using ${name}'s services, you accept and agree to be bound by these Terms.`,
  },
  {
    id: 'use-license',
    title: '2. Use License',
    key: 'use_license',
    fallback: `Permission is granted to temporarily view materials on ${name}'s website for personal, non-commercial use only.`,
  },
  {
    id: 'user-accounts',
    title: '3. User Accounts',
    key: 'user_accounts',
    fallback:
      'When you create an account you must provide accurate information. You are responsible for safeguarding your password and activity under your account.',
  },
  {
    id: 'prohibited-uses',
    title: '4. Prohibited Uses',
    key: 'prohibited_uses',
    fallback:
      'You may not use our service for unlawful purposes, to harass others, submit false information, or upload malicious code.',
  },
  {
    id: 'content-policy',
    title: '5. Content Policy',
    key: 'content_policy',
    fallback:
      'You are responsible for content you post, including its legality, reliability, and appropriateness.',
  },
  {
    id: 'privacy-policy',
    title: '6. Privacy Policy',
    key: 'privacy_policy',
    fallback: 'Your privacy is important to us. See our Privacy Policy for how we collect and protect information.',
  },
  {
    id: 'payment-terms',
    title: '7. Payment Terms',
    key: 'payment_terms',
    fallback:
      'All payments are processed securely. By purchasing you agree to pay charges including applicable taxes and fees.',
  },
  {
    id: 'refund-policy',
    title: '8. Refund Policy',
    key: 'refund_policy',
    fallback:
      'We offer a 30-day return policy for most items. Proof of purchase is required. Custom products may be excluded.',
  },
  {
    id: 'disclaimer',
    title: '9. Disclaimer',
    key: 'disclaimer',
    fallback: `Information is provided "as is". To the fullest extent permitted by law, ${name} excludes liability for damages from use of the service.`,
  },
  {
    id: 'governing-law',
    title: '10. Governing Law',
    key: 'governing_law',
    fallback: `These terms are governed by the laws of the jurisdiction where ${name} operates.`,
  },
  {
    id: 'changes',
    title: '11. Changes to Terms',
    key: 'changes_to_terms',
    fallback: 'We may modify these Terms at any time. Continued use means you accept the updated Terms.',
  },
  {
    id: 'service-agreement',
    title: '12. Service Agreement',
    key: 'service_agreement',
    fallback: 'By purchasing our services or products, you agree to the terms in our Service Agreement.',
  },
];

const PRIVACY_SECTIONS = [
  {
    id: 'intro',
    title: 'Introduction',
    body: 'We value your privacy. This Privacy Policy explains how we collect, use, and safeguard your information when you use GUZE services. By using our app or site, you agree to this policy.',
  },
  {
    id: 'collect',
    title: 'Information We Collect',
    body: '• Account details (name, email, phone)\n• Order and payment information needed to fulfill purchases\n• Shipping and billing addresses you provide\n• Usage data such as pages visited and device information',
  },
  {
    id: 'use',
    title: 'How We Use Your Information',
    body: '• To provide and maintain our services\n• To process orders, payments, and deliveries\n• To communicate about your account, orders, and support\n• To improve products, services, and experience',
  },
  {
    id: 'share',
    title: 'Data Sharing',
    body: 'We do not sell your personal information. We may share data with trusted partners who help operate our business, under confidentiality agreements.',
  },
  {
    id: 'security',
    title: 'Security',
    body: 'We use reasonable security measures to protect your data. No method of transmission or storage is 100% secure.',
  },
  {
    id: 'choices',
    title: 'Your Choices',
    body: 'Update account details from Profile. To delete your account or ask about your data, contact support@guzekustomz.com.',
  },
  {
    id: 'contact',
    title: 'Contact Us',
    body: 'For privacy questions, email support@guzekustomz.com.',
  },
];

export default function LegalScreen({ route }) {
  const type = route.params?.type || 'terms';
  const [companyName, setCompanyName] = useState('GUZE');
  const [sections, setSections] = useState({});
  const [overview, setOverview] = useState('');
  const [expanded, setExpanded] = useState({});
  const [loading, setLoading] = useState(type === 'terms');

  useEffect(() => {
    if (type !== 'terms') return;
    (async () => {
      setLoading(true);
      try {
        const { response, data } = await apiFetch('/company-settings/public/terms');
        const payload = data?.data || data || {};
        if (response.ok) {
          setCompanyName(payload.company?.name || 'GUZE');
          setSections(payload.sections || {});
          setOverview(
            stripHtml(payload.sections?.overview) ||
              `Welcome to ${payload.company?.name || 'GUZE'}. These Terms of Service govern your use of our website and services.`
          );
        }
      } catch {
        setOverview('Welcome to GUZE. These Terms of Service govern your use of our services.');
      } finally {
        setLoading(false);
      }
    })();
  }, [type]);

  const termsItems = useMemo(() => {
    const name = companyName || 'GUZE';
    return TERMS_FALLBACKS(name).map((row) => ({
      id: row.id,
      title: row.title,
      body: stripHtml(sections[row.key]) || row.fallback,
    }));
  }, [companyName, sections]);

  const title =
    type === 'privacy' ? 'Privacy Policy' : type === 'returns' ? 'Returns Policy' : 'Terms of Service';

  if (loading) {
    return (
      <Screen showTabs>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={colors.navyDeep} />
        </View>
      </Screen>
    );
  }

  if (type === 'privacy') {
    return (
      <Screen showTabs>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
          <Text className="text-2xl font-bold text-navyDeep">{title}</Text>
          <Text className="mt-1 text-sm text-muted">
            Last updated: {new Date().toLocaleDateString()}
          </Text>
          {PRIVACY_SECTIONS.map((s) => (
            <View key={s.id} className="mt-5 rounded-2xl border border-gray-200 bg-white p-4">
              <Text className="mb-2 text-lg font-semibold text-navyDeep">{s.title}</Text>
              <Text className="text-sm leading-6 text-gray-700">{s.body}</Text>
            </View>
          ))}
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen showTabs>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <Text className="text-center text-2xl font-bold text-navyDeep">
          {companyName} — {title}
        </Text>
        <Text className="mt-1 text-center text-sm text-muted">
          Last updated: {new Date().toLocaleDateString()}
        </Text>
        <Text className="mt-1 text-center text-sm text-gray-500">
          Please read these terms carefully before using our service.
        </Text>

        <View className="mt-6 rounded-2xl border border-gray-200 bg-white p-4">
          <Text className="mb-2 text-lg font-semibold text-navyDeep">Introduction</Text>
          <Text className="text-sm leading-6 text-gray-600">{overview}</Text>
        </View>

        <View className="mt-4">
          {termsItems.map((section) => {
            const open = !!expanded[section.id];
            return (
              <View
                key={section.id}
                className="mb-3 overflow-hidden rounded-2xl border border-gray-200 bg-white"
              >
                <Pressable
                  onPress={() => setExpanded((p) => ({ ...p, [section.id]: !p[section.id] }))}
                  className="flex-row items-center px-4 py-4"
                >
                  <Text className="mr-3 flex-1 text-base font-semibold text-navyDeep">
                    {section.title}
                  </Text>
                  <Ionicons
                    name={open ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#9CA3AF"
                  />
                </Pressable>
                {open ? (
                  <View className="border-t border-gray-100 px-4 pb-4 pt-3">
                    <Text className="text-sm leading-6 text-gray-600">{section.body}</Text>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </Screen>
  );
}
