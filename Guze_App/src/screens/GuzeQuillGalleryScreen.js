import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Screen from '../components/Screen';
import { showAlert } from '../contexts/AlertContext';

const quillImg = require('../../assets/home/quill.png');

const ITEMS = [
  {
    id: 1,
    title: 'Educational Story 1',
    description:
      'Discover the world of learning through our engaging educational stories. Each story helps children develop reading skills while having fun.',
  },
  {
    id: 2,
    title: 'Comic Adventure 1',
    description:
      'Join our characters on adventures that teach valuable lessons — comics that combine entertainment with education.',
  },
  {
    id: 3,
    title: 'Writing Workshop',
    description:
      'Learn creative writing through interactive workshops — perfect for young minds eager to express themselves.',
  },
  {
    id: 4,
    title: 'Reading Class',
    description:
      'Improve comprehension and vocabulary with structured reading classes designed to make learning enjoyable.',
  },
];

export default function GuzeQuillGalleryScreen() {
  return (
    <Screen showTabs>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <Text className="mb-6 text-3xl font-bold">
          <Text className="text-[#333B8A]">Guze</Text>
          <Text className="text-[#ffb400]">Quill</Text>
          <Text className="text-black"> gallery</Text>
        </Text>

        {ITEMS.map((item) => (
          <View
            key={item.id}
            className="mb-4 overflow-hidden rounded-[20px] border border-gray-100 bg-white shadow-sm"
          >
            <View className="h-40 items-center justify-center bg-gray-100">
              <Image
                source={quillImg}
                style={{ width: '90%', height: '90%' }}
                contentFit="contain"
              />
            </View>
            <View className="p-4">
              <Text className="mb-1 text-lg font-bold text-navyDeep">Text</Text>
              <Text className="mb-4 text-sm leading-5 text-gray-600">{item.description}</Text>
              <Pressable
                onPress={() => showAlert(item.title, 'Reading experience coming soon.')}
                className="self-end rounded-full bg-[#ffb400] px-6 py-3"
              >
                <Text className="font-bold uppercase text-white">Read</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}
