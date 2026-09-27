import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, View } from 'react-native';

/**
 * Unique Guze menu trigger — soft cream orb with staggered navy
 * "stitch" bars + orange paint dab. Morphs into a two-tone X when open.
 */
export default function GuzeMenuButton({ open, onPress, accessibilityLabel }) {
  const progress = useRef(new Animated.Value(open ? 1 : 0)).current;
  const bounce = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(progress, {
      toValue: open ? 1 : 0,
      friction: 6,
      tension: 120,
      useNativeDriver: false,
    }).start();
  }, [open, progress]);

  const onPressIn = () => {
    Animated.spring(bounce, {
      toValue: 0.9,
      friction: 5,
      useNativeDriver: true,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(bounce, {
      toValue: 1,
      friction: 4,
      tension: 160,
      useNativeDriver: true,
    }).start();
  };

  const topRot = progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] });
  const botRot = progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-45deg'] });
  const midOpacity = progress.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 0.2, 0] });
  const midScale = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.2] });
  const topY = progress.interpolate({ inputRange: [0, 1], outputRange: [-5.5, 0] });
  const botY = progress.interpolate({ inputRange: [0, 1], outputRange: [5.5, 0] });
  const topW = progress.interpolate({ inputRange: [0, 1], outputRange: [14, 16] });
  const midW = progress.interpolate({ inputRange: [0, 1], outputRange: [10, 4] });
  const botW = progress.interpolate({ inputRange: [0, 1], outputRange: [16, 16] });
  const dabScale = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const dabOpacity = progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.4, 0] });
  const ring = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(255,165,0,0)', 'rgba(255,165,0,0.35)'],
  });

  return (
    <Pressable
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      accessibilityLabel={accessibilityLabel}
      hitSlop={6}
    >
      <Animated.View
        style={{
          marginLeft: 4,
          width: 38,
          height: 38,
          borderRadius: 19,
          transform: [{ scale: bounce }],
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Soft outer glow ring when open */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: 38,
            height: 38,
            borderRadius: 19,
            borderWidth: 2,
            borderColor: ring,
          }}
        />

        {/* Cream orb body */}
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            backgroundColor: '#FEF7DD',
            borderWidth: 1.5,
            borderColor: '#333B8A',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            shadowColor: '#333B8A',
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.18,
            shadowRadius: 5,
            elevation: 4,
          }}
        >
          {/* Orange paint dab — Guze accent */}
          <Animated.View
            style={{
              position: 'absolute',
              top: 5,
              right: 6,
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: '#FFA500',
              opacity: dabOpacity,
              transform: [{ scale: dabScale }],
            }}
          />

          {/* Staggered stitch / brush bars → X */}
          <View style={{ width: 18, height: 16, alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View
              style={{
                position: 'absolute',
                height: 2.5,
                borderRadius: 2,
                backgroundColor: '#333B8A',
                width: topW,
                transform: [{ translateY: topY }, { rotate: topRot }],
              }}
            />
            <Animated.View
              style={{
                position: 'absolute',
                height: 2.5,
                borderRadius: 2,
                backgroundColor: '#FFA500',
                width: midW,
                alignSelf: 'flex-start',
                marginLeft: 2,
                opacity: midOpacity,
                transform: [{ scaleX: midScale }],
              }}
            />
            <Animated.View
              style={{
                position: 'absolute',
                height: 2.5,
                borderRadius: 2,
                backgroundColor: '#333B8A',
                width: botW,
                transform: [{ translateY: botY }, { rotate: botRot }],
              }}
            />
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );
}
