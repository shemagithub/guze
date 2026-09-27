import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Screen from '../components/Screen';

const STORIES = [
  {
    id: 1,
    title: 'My First Story',
    description:
      'Start your own GuzeQuill adventure — sketch ideas, characters, and lessons for young readers.',
  },
  {
    id: 2,
    title: 'Adventure Tale',
    description:
      'Build an exciting journey that teaches courage, curiosity, and kindness through comics.',
  },
  {
    id: 3,
    title: 'Learning Journey',
    description:
      'Blend reading practice with playful storytelling tailored for early learners.',
  },
  {
    id: 4,
    title: 'Creative Writing',
    description:
      'Craft short chapters and dialogue that help children love writing.',
  },
];

export default function GuzeQuillCreateScreen({ navigation }) {
  const bookSession = () => {
    navigation.navigate('Book', {
      serviceDetails: {
        service: 'GuzeQuill',
        mainService: 'GuzeQuill',
        locations: ['Main Branch', 'City Center', 'East Wing'],
        services: ['Comic Book Session', 'Writing Workshop', 'Reading Class'],
        defaultDescription: 'Book your educational session with GuzeQuill',
      },
    });
  };

  return (
    <Screen showTabs>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <View className="mb-4 items-center">
          <View className="h-16 w-16 rounded-full bg-[#333B8A] shadow-sm" />
        </View>

        <View className="rounded-[28px] bg-white p-4 shadow-sm">
          <Text className="mb-5 text-3xl font-bold text-navyDeep">STORY TITLE</Text>

          {STORIES.map((item) => (
            <View
              key={item.id}
              className="mb-4 overflow-hidden rounded-[20px] border border-gray-200 bg-white"
            >
              <View className="h-28 items-center justify-center bg-gray-200">
                <Text className="text-lg font-bold text-gray-500">Text</Text>
              </View>
              <View className="p-4">
                <Text className="mb-1 font-bold text-navyDeep">{item.title}</Text>
                <Text className="mb-3 text-sm leading-5 text-gray-600">{item.description}</Text>
                <Pressable
                  onPress={bookSession}
                  className="self-end rounded-full bg-[#ffb400] px-5 py-2.5"
                >
                  <Text className="font-bold uppercase text-white">Create</Text>
                </Pressable>
              </View>
            </View>
          ))}

          <Pressable
            onPress={bookSession}
            className="mt-2 items-center rounded-full bg-[#333B8A] py-4"
          >
            <Text className="font-bold text-white">Book GuzeQuill Session</Text>
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
}
