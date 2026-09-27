import React, { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import Input from '../components/Input';
import Button from '../components/Button';
import { apiFetch } from '../utils/apiClient';
import { useApp } from '../contexts/AppContext';
import { showAlert } from '../contexts/AlertContext';

const DEFAULT_WHATSAPP = 'https://wa.me/250781532922';
const DEFAULT_INSTAGRAM = 'https://www.instagram.com/guzekustomz';
const DEFAULT_PHONE = '+250 781 532 922';
const DEFAULT_EMAIL = 'support@guzekustomz.com';

function digitsOnly(value) {
  return String(value || '').replace(/\D/g, '');
}

/**
 * Build a WhatsApp deep link from API social payload or phone string.
 */
function resolveWhatsAppUrl(socialWhatsapp, fallbackPhone) {
  const raw = socialWhatsapp;
  if (!raw) {
    const phone = digitsOnly(fallbackPhone) || '250781532922';
    return `https://wa.me/${phone}`;
  }

  if (typeof raw === 'string') {
    const s = raw.trim();
    if (!s) return DEFAULT_WHATSAPP;
    if (/^https?:\/\//i.test(s) || /^whatsapp:/i.test(s)) return s;
    const phone = digitsOnly(s);
    return phone ? `https://wa.me/${phone}` : DEFAULT_WHATSAPP;
  }

  const url = String(raw.url || raw.value || '').trim();
  const phone = digitsOnly(raw.phone || raw.username || '');
  if (url) {
    if (/^https?:\/\//i.test(url) || /^whatsapp:/i.test(url)) return url;
    const fromUrl = digitsOnly(url);
    if (fromUrl) return `https://wa.me/${fromUrl}`;
  }
  if (phone) return `https://wa.me/${phone}`;
  const fallback = digitsOnly(fallbackPhone) || '250781532922';
  return `https://wa.me/${fallback}`;
}

/**
 * Build an Instagram profile URL from API social payload.
 */
function resolveInstagramUrl(socialInstagram) {
  const raw = socialInstagram;
  if (!raw) return DEFAULT_INSTAGRAM;

  if (typeof raw === 'string') {
    const s = raw.trim();
    if (!s) return DEFAULT_INSTAGRAM;
    if (/^https?:\/\//i.test(s)) return s;
    const user = s.replace(/^@/, '').replace(/^instagram\.com\//i, '').replace(/^www\./i, '');
    return user ? `https://www.instagram.com/${user}` : DEFAULT_INSTAGRAM;
  }

  const url = String(raw.profileUrl || raw.url || raw.value || '').trim();
  const username = String(raw.username || '')
    .trim()
    .replace(/^@/, '');

  if (url) {
    if (/^https?:\/\//i.test(url)) return url;
    const user = url.replace(/^@/, '').replace(/^instagram\.com\//i, '').replace(/^www\./i, '');
    if (user) return `https://www.instagram.com/${user}`;
  }
  if (username) return `https://www.instagram.com/${username}`;
  return DEFAULT_INSTAGRAM;
}

async function openExternal(url, label) {
  try {
    const target = String(url || '').trim();
    if (!target) {
      showAlert(label, `${label} link is not available right now.`);
      return;
    }
    const supported = await Linking.canOpenURL(target);
    if (!supported) {
      // Still try — canOpenURL is unreliable for https on some Android builds.
      await Linking.openURL(target);
      return;
    }
    await Linking.openURL(target);
  } catch (e) {
    showAlert(label, e?.message || `Could not open ${label}. Please try again.`);
  }
}

export default function ContactScreen() {
  const { t } = useApp();
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState({
    email: DEFAULT_EMAIL,
    phone: DEFAULT_PHONE,
    address: 'Kigali, Rwanda',
    hours: 'Mon–Fri 9:30 AM – 7:30 PM · Sat 10:00 AM – 6:00 PM',
  });
  const [social, setSocial] = useState({});
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    notes: '',
  });

  useEffect(() => {
    (async () => {
      try {
        const [contact, socialRes] = await Promise.all([
          apiFetch('/company-settings/public/contact'),
          apiFetch('/company-settings/public/social'),
        ]);
        if (contact.response.ok) {
          const d = contact.data?.data || contact.data || {};
          setInfo((prev) => ({
            email: d.email || d.contact_email || prev.email,
            phone: d.phone || d.contact_phone || prev.phone,
            address: d.address || d.contact_address || prev.address,
            hours: d.business_hours || d.hours || prev.hours,
          }));
        }
        if (socialRes.response.ok) {
          setSocial(socialRes.data?.data || socialRes.data || {});
        }
      } catch {
        /* keep defaults */
      }
    })();
  }, []);

  const whatsappUrl = useMemo(
    () => resolveWhatsAppUrl(social.whatsapp, info.phone) || DEFAULT_WHATSAPP,
    [social.whatsapp, info.phone]
  );
  const instagramUrl = useMemo(
    () => resolveInstagramUrl(social.instagram) || DEFAULT_INSTAGRAM,
    [social.instagram]
  );

  const submit = async () => {
    if (!form.first_name.trim() || !form.last_name.trim() || !form.email.trim()) {
      showAlert('Contact', 'First name, last name and email are required.');
      return;
    }
    setBusy(true);
    try {
      const { response, data } = await apiFetch('/contact', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          phone: form.phone
            ? `+250${String(form.phone).replace(/\D/g, '').replace(/^250/, '').replace(/^0/, '')}`
            : '',
        }),
      });
      if (!response.ok) throw new Error(data?.error || 'Failed to send');
      showAlert('Sent', 'Thanks for contacting GUZE Kustomz.');
      setForm({ first_name: '', last_name: '', email: '', phone: '', notes: '' });
    } catch (e) {
      showAlert('Contact', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <View className="mb-4 flex-row gap-3">
          <Pressable
            onPress={() => openExternal(whatsappUrl, 'WhatsApp')}
            className="flex-1 flex-row items-center justify-center rounded-full border border-black bg-white py-3"
          >
            <Ionicons name="logo-whatsapp" size={18} color="#25D366" />
            <Text className="ml-2 font-semibold text-navyDeep">WhatsApp</Text>
          </Pressable>
          <Pressable
            onPress={() => openExternal(instagramUrl, 'Instagram')}
            className="flex-1 flex-row items-center justify-center rounded-full border border-black bg-white py-3"
          >
            <Ionicons name="logo-instagram" size={18} color="#E1306C" />
            <Text className="ml-2 font-semibold text-navyDeep">Instagram</Text>
          </Pressable>
        </View>

        <Text className="mb-4 text-2xl font-bold text-black">Contact Us</Text>

        <Input
          label="First Name*"
          value={form.first_name}
          onChangeText={(v) => setForm({ ...form, first_name: v })}
          autoCapitalize="words"
          placeholder="First Name*"
        />
        <Input
          label="Last Name*"
          value={form.last_name}
          onChangeText={(v) => setForm({ ...form, last_name: v })}
          autoCapitalize="words"
          placeholder="Last Name*"
        />
        <Input
          label="Email Address*"
          value={form.email}
          onChangeText={(v) => setForm({ ...form, email: v })}
          keyboardType="email-address"
          placeholder="Email Address*"
        />
        <View className="mb-3 flex-row gap-2">
          <View className="w-[110px] justify-center rounded-2xl border border-black/20 bg-creamSoft px-3 py-3.5">
            <Text className="font-semibold text-primary">🇷🇼 +250</Text>
          </View>
          <View className="flex-1">
            <Input
              value={form.phone}
              onChangeText={(v) => setForm({ ...form, phone: v })}
              keyboardType="phone-pad"
              placeholder="+250 Phone*"
              className="mb-0"
            />
          </View>
        </View>
        <Input
          label="Notes"
          value={form.notes}
          onChangeText={(v) => setForm({ ...form, notes: v })}
          multiline
          placeholder="Notes"
        />
        <Button title="Submit" onPress={submit} loading={busy} className="mt-1" />

        <Text className="mb-2 mt-8 text-2xl font-bold text-black">Have a question?</Text>
        <Text className="mb-4 text-muted">
          Feel free to contact us whenever you have a question and/or suggestion
        </Text>

        <Text className="font-bold text-black">Email</Text>
        <Pressable onPress={() => openExternal(`mailto:${info.email}`, 'Email')} className="mb-3">
          <Text className="text-navyDeep underline">{info.email}</Text>
        </Pressable>

        <Text className="font-bold text-black">Phone</Text>
        <Pressable
          onPress={() => openExternal(`tel:${digitsOnly(info.phone)}`, 'Phone')}
          className="mb-3"
        >
          <Text className="text-navyDeep underline">{info.phone}</Text>
        </Pressable>

        <Text className="font-bold text-black">Address</Text>
        <Text className="mb-3 text-navyDeep">{info.address}</Text>
        <Text className="font-bold text-black">Business Hours</Text>
        <Text className="mb-3 text-navyDeep">{info.hours}</Text>
      </ScrollView>
    </Screen>
  );
}
