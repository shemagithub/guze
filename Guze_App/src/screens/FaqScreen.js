import React, { useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import { colors } from '../theme/colors';

const FAQ_DATA = [
  {
    id: 'account-1',
    category: 'account',
    question: 'How do I create an account?',
    answer:
      'Creating an account is easy! Tap Register, fill in your name, email, phone, and password. You\'ll receive a verification email to confirm your account.',
  },
  {
    id: 'account-2',
    category: 'account',
    question: 'I forgot my password. How can I reset it?',
    answer:
      'Tap "Forgot password" on the login screen, enter your email, and we\'ll send a verification code. Enter the code and create a new password. Codes expire in 10 minutes.',
  },
  {
    id: 'account-3',
    category: 'account',
    question: 'Can I change my email address?',
    answer:
      'Yes — update it from profile settings. You\'ll need to verify the new email before the change takes effect.',
  },
  {
    id: 'orders-1',
    category: 'orders',
    question: 'How do I place an order?',
    answer:
      'Browse the Store or Art Gallery, add items to your cart, and checkout. Provide shipping and payment details. You\'ll get an order confirmation email.',
  },
  {
    id: 'orders-2',
    category: 'orders',
    question: 'Can I modify or cancel my order?',
    answer:
      'You can modify or cancel within 24 hours of placing it. After that contact support — the order may already be in progress.',
  },
  {
    id: 'orders-3',
    category: 'orders',
    question: 'How do I track my order?',
    answer:
      'Open Profile → Orders after logging in. You\'ll see status updates, and email alerts when your order ships.',
  },
  {
    id: 'shipping-1',
    category: 'shipping',
    question: 'What shipping options do you offer?',
    answer:
      'We offer standard and express options depending on location. Times and costs are shown at checkout.',
  },
  {
    id: 'shipping-2',
    category: 'shipping',
    question: 'Do you ship internationally?',
    answer:
      'Yes. GUZE Kustomz serves clients in Rwanda and worldwide. International times vary; customs fees may apply.',
  },
  {
    id: 'shipping-3',
    category: 'shipping',
    question: 'How much does shipping cost?',
    answer:
      'Shipping depends on destination and method. Rates are calculated at checkout.',
  },
  {
    id: 'returns-1',
    category: 'returns',
    question: 'What is your return policy?',
    answer:
      'We offer a 30-day return window for most items in original condition. Personalized or custom products may not be eligible.',
  },
  {
    id: 'returns-2',
    category: 'returns',
    question: 'How do I return an item?',
    answer:
      'Open Returns Policy from the profile menu or contact support. We\'ll share a return label and steps. Refunds typically process within 5–7 business days after we receive the item.',
  },
  {
    id: 'returns-3',
    category: 'returns',
    question: 'How long does it take to process a refund?',
    answer:
      'Once we receive your return, refunds usually post in 5–7 business days to the original payment method.',
  },
  {
    id: 'payment-1',
    category: 'payment',
    question: 'What payment methods do you accept?',
    answer:
      'We accept Mobile Money, Visa/Mastercard, and other secure options available at checkout (including XentriPay where enabled).',
  },
  {
    id: 'payment-2',
    category: 'payment',
    question: 'Is my payment information secure?',
    answer:
      'Yes. Payments use industry-standard encryption through our payment partners. We never store full card numbers on our servers.',
  },
  {
    id: 'general-1',
    category: 'general',
    question: 'What is Guze?',
    answer:
      'GUZE Kustomz is a creative brand in Kigali, Rwanda offering custom shoes, fashion design, art supplies, gallery artwork, and bespoke creative services.',
  },
  {
    id: 'general-2',
    category: 'general',
    question: 'How can I contact customer support?',
    answer:
      'WhatsApp +250 781 532 922, email support@guzekustomz.com, or the Contact screen. Mon–Fri 9:30 AM – 7:30 PM, Sat 10:00 AM – 6:00 PM.',
  },
  {
    id: 'general-3',
    category: 'general',
    question: 'Do you have a mobile app?',
    answer:
      'You\'re using the GUZE mobile app — the same Store, Gallery, custom orders, and support as the website.',
  },
];

const CATEGORIES = [
  { id: 'all', name: 'All' },
  { id: 'account', name: 'Account' },
  { id: 'orders', name: 'Orders' },
  { id: 'shipping', name: 'Shipping' },
  { id: 'returns', name: 'Returns' },
  { id: 'payment', name: 'Payment' },
  { id: 'general', name: 'General' },
];

export default function FaqScreen({ navigation }) {
  const [expanded, setExpanded] = useState({});
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_DATA.filter((faq) => {
      const catOk = category === 'all' || faq.category === category;
      const searchOk =
        !q ||
        faq.question.toLowerCase().includes(q) ||
        faq.answer.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [query, category]);

  return (
    <Screen showTabs>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <Text className="text-center text-2xl font-bold text-navyDeep">
          Frequently Asked Questions
        </Text>
        <Text className="mt-2 text-center text-sm text-gray-600">
          Find quick answers about our services
        </Text>

        <View className="mt-5 flex-row items-center rounded-xl border border-gray-300 bg-white px-3">
          <Ionicons name="search" size={18} color="#9CA3AF" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search FAQs..."
            placeholderTextColor="#9CA3AF"
            className="ml-2 flex-1 py-3.5 text-base text-gray-800"
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mt-4"
          contentContainerStyle={{ gap: 8 }}
        >
          {CATEGORIES.map((c) => {
            const active = category === c.id;
            return (
              <Pressable
                key={c.id}
                onPress={() => setCategory(c.id)}
                className={`rounded-lg px-3.5 py-2 ${
                  active ? 'bg-[#FFA500]' : 'border border-gray-300 bg-white'
                }`}
              >
                <Text className={`text-sm font-medium ${active ? 'text-white' : 'text-gray-700'}`}>
                  {c.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View className="mt-5">
          {filtered.length ? (
            filtered.map((faq) => {
              const open = !!expanded[faq.id];
              return (
                <View
                  key={faq.id}
                  className="mb-3 overflow-hidden rounded-2xl border border-gray-200 bg-white"
                >
                  <Pressable
                    onPress={() => setExpanded((p) => ({ ...p, [faq.id]: !p[faq.id] }))}
                    className="flex-row items-center px-4 py-4"
                  >
                    <Text className="mr-3 flex-1 text-base font-semibold text-navyDeep">
                      {faq.question}
                    </Text>
                    <Ionicons
                      name={open ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color="#9CA3AF"
                    />
                  </Pressable>
                  {open ? (
                    <View className="border-t border-gray-100 px-4 pb-4 pt-3">
                      <Text className="text-sm leading-6 text-gray-600">{faq.answer}</Text>
                    </View>
                  ) : null}
                </View>
              );
            })
          ) : (
            <View className="items-center py-12">
              <Ionicons name="help-circle-outline" size={48} color="#D1D5DB" />
              <Text className="mt-3 font-semibold text-gray-600">No results found</Text>
              <Text className="mt-1 text-center text-sm text-gray-400">
                Try different keywords or another category.
              </Text>
            </View>
          )}
        </View>

        <View className="mt-6 rounded-2xl border border-gray-200 bg-white px-5 py-7">
          <Text className="text-center text-xl font-semibold text-navyDeep">
            Still have questions?
          </Text>
          <Text className="mt-2 text-center text-sm text-gray-600">
            Our support team is here to help!
          </Text>
          <Pressable
            onPress={() => Linking.openURL('mailto:support@guzekustomz.com')}
            className="mt-5 items-center rounded-xl bg-[#FFA500] py-3"
          >
            <Text className="font-semibold text-white">Email Support</Text>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('Contact')}
            className="mt-3 items-center rounded-xl border border-[#FFA500] py-3"
          >
            <Text className="font-semibold text-[#FFA500]">Contact Us</Text>
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
}
