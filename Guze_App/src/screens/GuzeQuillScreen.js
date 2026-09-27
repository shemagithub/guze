import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Screen from '../components/Screen';

const quillImg = require('../../assets/home/quill.png');

/**
 * GuzeQuill Books — mirrors guze_project/pages/GuzeQuill
 */
export default function GuzeQuillScreen({ navigation }) {
  return (
    <Screen showTabs>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <View className="mb-6 flex-row items-center">
          <View className="mr-3 h-12 w-12 items-center justify-center rounded-full bg-[#333B8A] shadow-sm">
            <Text className="text-xl font-bold text-white">G</Text>
          </View>
          <Text className="text-3xl font-bold">
            <Text className="text-[#333B8A]">Guze</Text>
            <Text className="text-[#ffb400]">Quill</Text>
          </Text>
        </View>

        <View className="rounded-[28px] bg-white p-4 shadow-sm">
          <View className="mb-4 h-56 items-center justify-center overflow-hidden rounded-[20px] bg-gray-100">
            <Image
              source={quillImg}
              style={{ width: '100%', height: '100%' }}
              contentFit="contain"
            />
          </View>

          <Text className="mb-2 text-xl font-bold text-navyDeep">Text</Text>
          <Text className="mb-6 text-base leading-6 text-gray-700">
            Teach your children to read and write easily! Dive into a world of excellent people with
            GuzeQuill captivating comics and educational books. Our carefully crafted content helps
            young minds explore, learn, and grow through engaging stories and interactive learning
            experiences.
          </Text>

          <Pressable
            onPress={() => navigation.navigate('GuzeQuillGallery')}
            className="mb-3 items-center rounded-full bg-[#ffb400] py-4"
          >
            <Text className="text-base font-bold uppercase tracking-wide text-white">
              View Gallery
            </Text>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('GuzeQuillCreate')}
            className="items-center rounded-full bg-[#ffb400] py-4"
          >
            <Text className="text-base font-bold uppercase tracking-wide text-white">
              Create Mine
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
}
