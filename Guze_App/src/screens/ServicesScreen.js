import React from 'react';
import {
  Dimensions,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import Screen from '../components/Screen';
import { colors } from '../theme/colors';

const { width: SCREEN_W } = Dimensions.get('window');
const IMAGE_H = Math.min(Math.round((SCREEN_W - 64) * 0.72), 280);

const SERVICES = [
  {
    id: 'kustomz',
    prefix: 'Guze',
    suffix: 'Kustomz',
    description:
      'Your footwear, your canvas. GUZE elevates your shoe game with custom designs that turn every step into a masterpiece. Click to unleash your unique style.',
    image: require('../../assets/home/gitanu.png'),
    buttonText: 'SHOP NOW',
    action: { type: 'navigate', route: 'StoreTab' },
  },
  {
    id: 'quill',
    prefix: 'Guze',
    suffix: 'Quill',
    description:
      'Teach your children to read and write easily! Dive into world of excellent people with GuzeQuill captivating comics and educational books.',
    image: require('../../assets/home/quill.png'),
    buttonText: 'EXPLORE MORE',
    action: { type: 'navigate', route: 'ComingSoon' },
  },
  {
    id: 'mall',
    prefix: 'Guze',
    suffix: 'Mall',
    description:
      'Artists! Fuel your creativity with premium art supplies. From brushes to canvases, we have everything an artist needs to bring their vision to life. Shop now for endless inspiration!',
    image: require('../../assets/home/mall.png'),
    buttonText: 'SHOP NOW',
    action: { type: 'navigate', route: 'ComingSoon' },
  },
  {
    id: 'paint',
    prefix: 'Paint',
    suffix: 'Guze',
    description:
      'Unleash the inner artist within you and turn blank canvas into breathtaking masterpieces with our guidance as painting professionals.',
    image: require('../../assets/home/painter.png'),
    buttonText: 'BOOK NOW',
    action: { type: 'book', service: 'PaintGuze' },
  },
  {
    id: 'dance',
    prefix: 'Guze',
    suffix: 'Dance',
    description:
      "Move, groove and express yourself! GUZE's dance classes bring rhythm and passion together, whether you're a beginner or a pro. Sign up now and let your body tell a story.",
    image: require('../../assets/home/dancer.png'),
    buttonText: 'BOOK NOW',
    action: { type: 'book', service: 'GuzeDance' },
  },
];

function ServiceCard({ service, onPress }) {
  return (
    <View
      className="mb-5 overflow-hidden rounded-[30px] bg-white px-5 pb-6 pt-6"
      style={{
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.12,
        shadowRadius: 16,
        elevation: 6,
      }}
    >
      <Text className="mb-5 text-center text-3xl font-extrabold">
        <Text style={{ color: colors.navy }}>{service.prefix}</Text>
        <Text style={{ color: colors.gold }}>{service.suffix}</Text>
      </Text>

      <View className="mb-5 w-full items-center" style={{ height: IMAGE_H }}>
        <Image
          source={service.image}
          style={{ width: '100%', height: '100%' }}
          contentFit="contain"
        />
      </View>

      <Text className="mb-6 text-center text-base leading-6 text-gray-700">
        {service.description}
      </Text>

      <Pressable
        onPress={onPress}
        className="mx-auto w-full max-w-[90%] items-center rounded-full bg-[#ffb400] py-3.5"
        style={{
          shadowColor: '#000',
          shadowOffset: { width: 2, height: 2 },
          shadowOpacity: 0.15,
          shadowRadius: 6,
          elevation: 3,
        }}
      >
        <Text className="text-base font-bold uppercase tracking-wide text-white">
          {service.buttonText}
        </Text>
      </Pressable>
    </View>
  );
}

export default function ServicesScreen({ navigation }) {
  const handlePress = (service) => {
    if (service.action.type === 'book') {
      navigation.navigate('Book', { service: service.action.service });
      return;
    }
    navigation.navigate(service.action.route);
  };

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 120 }}
      >
        <Text className="mb-5 text-3xl font-bold text-black">Services</Text>
        {SERVICES.map((service) => (
          <ServiceCard
            key={service.id}
            service={service}
            onPress={() => handlePress(service)}
          />
        ))}
      </ScrollView>
    </Screen>
  );
}
