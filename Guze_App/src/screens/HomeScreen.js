import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import Screen from '../components/Screen';
import { apiFetch } from '../utils/apiClient';
import { heroImageUrl, profileImageUrl } from '../config/api';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_W = Math.min(SCREEN_W - 48, 360);
const CARD_H = Math.round(CARD_W * 1.08);

const fallbackSlides = [
  {
    id: 'kustomz',
    title: 'GuzeKustomz',
    first: 'Guze',
    second: 'Kustomz',
    image: require('../../assets/home/gitanu.png'),
    route: 'StoreTab',
  },
  {
    id: 'quill',
    title: 'GuzeQuill',
    first: 'Guze',
    second: 'Quill',
    image: require('../../assets/home/quill.png'),
    route: 'ComingSoon',
  },
  {
    id: 'mall',
    title: 'GuzeMall',
    first: 'Guze',
    second: 'Mall',
    image: require('../../assets/home/mall.png'),
    route: 'ComingSoon',
  },
  {
    id: 'paint',
    title: 'PaintGuze',
    first: 'Paint',
    second: 'Guze',
    image: require('../../assets/home/painter.png'),
    route: 'ComingSoon',
  },
  {
    id: 'dance',
    title: 'GuzeDance',
    first: 'Guze',
    second: 'Dance',
    image: require('../../assets/home/dancer.png'),
    route: 'ComingSoon',
  },
];

const WELCOME =
  "Welcome to GUZE, where creativity meets craftsmanship. We specialize in bringing your unique style to life through custom fashion, bespoke shoe designs, and vibrant graphic art. Whether you're an artist seeking premium supplies or someone with a passion for individuality, GUZE is your ultimate destination for creativity and self-expression. Let's redefine art, one masterpiece at a time.";

function Stars({ rating = 5 }) {
  const n = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  return (
    <View className="flex-row">
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons
          key={i}
          name={i <= n ? 'star' : 'star-outline'}
          size={16}
          color="#FFA500"
          style={{ marginRight: 2 }}
        />
      ))}
    </View>
  );
}

export default function HomeScreen() {
  const navigation = useNavigation();
  const [slides, setSlides] = useState(fallbackSlides);
  const [slideIndex, setSlideIndex] = useState(0);
  const [reviews, setReviews] = useState([]);
  const [avgRating, setAvgRating] = useState(null);
  const [ratingCount, setRatingCount] = useState(0);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const slideTimer = useRef(null);
  const carouselRef = useRef(null);
  const slideIndexRef = useRef(0);

  useEffect(() => {
    slideIndexRef.current = slideIndex;
  }, [slideIndex]);

  const load = useCallback(async () => {
    try {
      const [heroRes, reviewRes] = await Promise.all([
        apiFetch('/hero'),
        apiFetch('/products/ratings/public?limit=12'),
      ]);

      if (heroRes?.response?.ok) {
        const raw = Array.isArray(heroRes.data)
          ? heroRes.data
          : heroRes.data?.sections || heroRes.data?.slides || [];
        if (Array.isArray(raw) && raw.length) {
          const mapped = raw.map((s, i) => {
            const title = s.title || s.name || fallbackSlides[i % fallbackSlides.length].title;
            const img = s.image || s.frontimage || s.background_image;
            const fb = fallbackSlides.find((f) => f.title === title) || fallbackSlides[i % fallbackSlides.length];
            return {
              id: String(s.id || title || i),
              title,
              first: fb.first,
              second: fb.second,
              image: img ? { uri: heroImageUrl(img) } : fb.image,
              route: title === 'GuzeKustomz' ? 'StoreTab' : 'ComingSoon',
            };
          });
          if (mapped.length) setSlides(mapped);
        }
      }

      const rData = reviewRes?.data;
      if (reviewRes?.response?.ok && rData) {
        let list = [];
        let avg = null;
        let count = 0;
        if (Array.isArray(rData.reviews)) {
          list = rData.reviews;
          avg = rData.average ?? rData.avg ?? rData.avgRating;
          count = rData.count ?? list.length;
        } else if (Array.isArray(rData)) {
          list = rData;
          count = list.length;
        } else if (Array.isArray(rData.data)) {
          list = rData.data;
          count = list.length;
        }
        const normalized = list.map((r, i) => ({
          id: String(r.id || i),
          name: r.name || r.user_name || r.customer_name || 'Customer',
          rating: Number(r.rating || r.stars || 5),
          comment: r.comment || r.review || r.text || '',
          text: r.text || (r.rating ? `Rated Guze ${r.rating}/5` : 'Rated Guze 5/5'),
          productTitle: r.product_title || r.productTitle || 'Verified customer',
          avatar: r.profile_image || r.profileImageUrl || r.avatar || null,
        }));
        if (normalized.length) {
          setReviews(normalized);
          setAvgRating(avg != null ? Number(avg).toFixed(0) : null);
          setRatingCount(count || normalized.length);
        }
      }
    } catch {
      /* keep fallbacks */
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (slides.length < 2 || paused) return undefined;
    slideTimer.current = setInterval(() => {
      const next = (slideIndexRef.current + 1) % slides.length;
      setSlideIndex(next);
      try {
        carouselRef.current?.scrollToIndex({ index: next, animated: true });
      } catch {
        carouselRef.current?.scrollToOffset({ offset: next * SCREEN_W, animated: true });
      }
    }, 4000);
    return () => clearInterval(slideTimer.current);
  }, [slides.length, paused]);

  useEffect(() => {
    if (reviews.length < 2) return undefined;
    const t = setInterval(() => {
      setReviewIndex((i) => (i + 1) % reviews.length);
    }, 4500);
    return () => clearInterval(t);
  }, [reviews.length]);

  const review = reviews[reviewIndex];

  const openSlide = useCallback(
    (slide) => {
      if (slide.route === 'StoreTab') {
        navigation.navigate('MainTabs', { screen: 'StoreTab' });
      } else if (slide.route === 'ComingSoon') {
        navigation.navigate('ComingSoon', { title: slide.title });
      }
    },
    [navigation]
  );

  const onCarouselScrollEnd = useCallback(
    (e) => {
      const x = e.nativeEvent.contentOffset.x;
      const index = Math.round(x / SCREEN_W);
      const clamped = Math.max(0, Math.min(slides.length - 1, index));
      setSlideIndex(clamped);
    },
    [slides.length]
  );

  const goToSlide = useCallback(
    (index) => {
      const clamped = Math.max(0, Math.min(slides.length - 1, index));
      setSlideIndex(clamped);
      try {
        carouselRef.current?.scrollToIndex({ index: clamped, animated: true });
      } catch {
        carouselRef.current?.scrollToOffset({ offset: clamped * SCREEN_W, animated: true });
      }
    },
    [slides.length]
  );

  const getItemLayout = useCallback(
    (_data, index) => ({ length: SCREEN_W, offset: SCREEN_W * index, index }),
    []
  );

  const renderSlide = useCallback(
    ({ item }) => (
      <View style={{ width: SCREEN_W }} className="items-center justify-center px-3">
        <View style={{ width: CARD_W + 20, height: CARD_H + 28 }} className="items-center justify-center">
          <View
            pointerEvents="none"
            className="absolute rounded-[32px] border border-black/5 bg-white"
            style={{
              width: CARD_W - 8,
              height: CARD_H - 8,
              top: 16,
              opacity: 0.5,
              transform: [{ scale: 0.94 }, { rotate: '-6deg' }],
            }}
          />
          <View
            pointerEvents="none"
            className="absolute rounded-[32px] border border-black/5 bg-white"
            style={{
              width: CARD_W,
              height: CARD_H,
              top: 8,
              opacity: 0.72,
              transform: [{ scale: 0.97 }, { rotate: '3deg' }],
            }}
          />

          <Pressable
            onPress={() => openSlide(item)}
            onPressIn={() => setPaused(true)}
            onPressOut={() => setPaused(false)}
            className="absolute items-center overflow-hidden rounded-[32px] border border-black/10 bg-white px-5 pb-6 pt-5"
            style={{
              width: CARD_W,
              height: CARD_H,
              top: 0,
              shadowColor: '#000',
              shadowOpacity: 0.18,
              shadowRadius: 24,
              shadowOffset: { width: 0, height: 14 },
              elevation: 10,
            }}
          >
            <Text className="mb-3 text-center text-[28px] font-bold leading-8">
              <Text style={{ color: '#2c2c6c' }}>{item.first}</Text>
              <Text style={{ color: '#FFA500' }}>{item.second}</Text>
            </Text>

            <View className="flex-1 items-center justify-center self-stretch">
              <View
                pointerEvents="none"
                className="absolute bottom-4 h-5 w-[75%] rounded-full bg-black/10"
                style={{ opacity: 0.35 }}
              />
              <Image
                source={item.image}
                style={{
                  width: '88%',
                  height: CARD_H - 110,
                  transform: [{ rotate: '-10deg' }],
                }}
                contentFit="contain"
              />
            </View>
          </Pressable>
        </View>
      </View>
    ),
    [openSlide]
  );

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        <View className="px-5 pt-6">
          <Text
            className="text-center font-bold text-navy"
            style={{ fontSize: 72, lineHeight: 76, letterSpacing: -1 }}
          >
            Guze
          </Text>
          <Text className="mx-auto mt-3 max-w-[420px] text-center text-[15px] leading-6 text-[#4B5563]">
            {WELCOME}
          </Text>

          <Pressable
            onPress={() => navigation.navigate('MainTabs', { screen: 'GalleryTab' })}
            className="mt-6 items-center rounded-full bg-navy py-4 shadow-md"
          >
            <Text className="text-base font-bold tracking-wide text-white">ART GALLERY</Text>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('MainTabs', { screen: 'StoreTab' })}
            className="mt-3 items-center rounded-full bg-storeOrange py-4 shadow-md"
          >
            <Text className="text-base font-bold tracking-wide text-white">STORE</Text>
          </Pressable>

          {/* What clients say */}
          <View className="mt-10">
            <View className="mb-3 flex-row items-center justify-between">
              <View className="flex-row items-center">
                <View className="mr-2 h-px w-6 bg-storeOrange" />
                <Text className="text-[11px] font-semibold uppercase tracking-[2px] text-navy/70">
                  What clients say
                </Text>
              </View>
              {ratingCount > 0 ? (
                <Text className="text-[11px] text-muted">
                  <Text className="font-semibold text-navy">{avgRating || review?.rating || 5}</Text>
                  {' '}
                  <Ionicons name="star" size={10} color="#FFA500" />
                  {' · '}
                  {ratingCount} ratings
                </Text>
              ) : null}
            </View>

            <View className="rounded-2xl border border-[#333B8A]/10 bg-white/90 px-4 py-4 shadow-sm">
              {review ? (
                <>
                  <Stars rating={review.rating} />
                  <Text className="mt-3 text-[15px] font-medium leading-6 text-navyDeep">
                    {review.comment ? `"${review.comment}"` : review.text}
                  </Text>
                  <View className="mt-4 flex-row items-center">
                    {review.avatar ? (
                      <Image
                        source={{ uri: profileImageUrl(review.avatar) }}
                        style={{ width: 40, height: 40, borderRadius: 20 }}
                        contentFit="cover"
                      />
                    ) : (
                      <View className="h-10 w-10 items-center justify-center rounded-full bg-navy">
                        <Text className="font-bold text-white">
                          {(review.name || 'C').charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}
                    <View className="ml-3 flex-1">
                      <Text className="font-bold text-navy">{review.name}</Text>
                      <Text className="text-xs text-muted">{review.productTitle}</Text>
                    </View>
                  </View>
                </>
              ) : (
                <>
                  <Stars rating={5} />
                  <Text className="mt-3 text-[15px] font-medium text-navyDeep">Rated Guze 5/5</Text>
                  <Text className="mt-2 text-sm text-muted">Be the first to share your experience.</Text>
                </>
              )}
            </View>
          </View>
        </View>

        {/* Brand carousel — swipe left / right */}
        <View className="mt-10 pb-8" style={{ height: CARD_H + 72 }}>
          <FlatList
            ref={carouselRef}
            data={slides}
            keyExtractor={(item) => item.id}
            horizontal
            pagingEnabled
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToInterval={SCREEN_W}
            snapToAlignment="center"
            disableIntervalMomentum
            bounces
            style={{ flexGrow: 0 }}
            getItemLayout={getItemLayout}
            onScrollBeginDrag={() => setPaused(true)}
            onMomentumScrollEnd={(e) => {
              onCarouselScrollEnd(e);
              setPaused(false);
            }}
            onScrollToIndexFailed={(info) => {
              setTimeout(() => {
                carouselRef.current?.scrollToOffset({
                  offset: info.index * SCREEN_W,
                  animated: true,
                });
              }, 80);
            }}
            renderItem={renderSlide}
          />

          {slides.length > 1 ? (
            <View className="mt-4 flex-row items-center justify-center gap-2">
              {slides.map((s, i) => (
                <Pressable
                  key={s.id}
                  onPress={() => goToSlide(i)}
                  hitSlop={10}
                  className={`rounded-full ${
                    i === slideIndex ? 'h-2.5 w-7 bg-storeOrange' : 'h-2.5 w-2.5 bg-[#D1D5DB]'
                  }`}
                />
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}
