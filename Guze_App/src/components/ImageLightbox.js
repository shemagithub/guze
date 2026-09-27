import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  StatusBar,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const DISMISS_DISTANCE = Math.min(140, SCREEN_H * 0.18);
const DISMISS_VELOCITY = 900;

function ZoomableImage({ uri, onZoomChange }) {
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const savedTx = useSharedValue(0);
  const savedTy = useSharedValue(0);

  const notifyZoom = (zoomed) => {
    onZoomChange?.(zoomed);
  };

  const reset = () => {
    'worklet';
    scale.value = withTiming(1);
    tx.value = withTiming(0);
    ty.value = withTiming(0);
    savedScale.value = 1;
    savedTx.value = 0;
    savedTy.value = 0;
    runOnJS(notifyZoom)(false);
  };

  const pinch = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = Math.min(4, Math.max(1, savedScale.value * e.scale));
    })
    .onEnd(() => {
      savedScale.value = scale.value;
      if (scale.value < 1.05) {
        reset();
      } else {
        runOnJS(notifyZoom)(true);
      }
    });

  // Pan only when zoomed so horizontal page swipe + vertical dismiss still work.
  const pan = Gesture.Pan()
    .averageTouches(true)
    .manualActivation(true)
    .onTouchesMove((_e, state) => {
      if (scale.value > 1.05) {
        state.activate();
      } else {
        state.fail();
      }
    })
    .onUpdate((e) => {
      if (scale.value <= 1.05) return;
      tx.value = savedTx.value + e.translationX;
      ty.value = savedTy.value + e.translationY;
    })
    .onEnd(() => {
      savedTx.value = tx.value;
      savedTy.value = ty.value;
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1.2) {
        reset();
      } else {
        scale.value = withTiming(2.5);
        savedScale.value = 2.5;
        runOnJS(notifyZoom)(true);
      }
    });

  const native = Gesture.Native();
  const composed = Gesture.Simultaneous(
    Gesture.Race(doubleTap, Gesture.Simultaneous(pinch, pan)),
    native
  );

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { scale: scale.value },
    ],
  }));

  useEffect(() => {
    scale.value = 1;
    tx.value = 0;
    ty.value = 0;
    savedScale.value = 1;
    savedTx.value = 0;
    savedTy.value = 0;
    notifyZoom(false);
  }, [uri]);

  return (
    <GestureDetector gesture={composed}>
      <Animated.View
        collapsable={false}
        style={[
          {
            width: SCREEN_W,
            height: SCREEN_H,
            justifyContent: 'center',
            alignItems: 'center',
          },
          style,
        ]}
      >
        <Image
          source={{ uri }}
          style={{ width: SCREEN_W, height: SCREEN_H * 0.85 }}
          contentFit="contain"
        />
      </Animated.View>
    </GestureDetector>
  );
}

/**
 * Full-screen gallery:
 * - swipe left/right → next/previous
 * - swipe down → close (when not zoomed)
 * - pinch / double-tap zoom
 */
export default function ImageLightbox({
  visible,
  images = [],
  index = 0,
  onClose,
  onIndexChange,
}) {
  const insets = useSafeAreaInsets();
  const listRef = useRef(null);
  const [current, setCurrent] = useState(index);
  const [zoomed, setZoomed] = useState(false);
  const uris = useMemo(() => (images || []).filter(Boolean), [images]);
  const safeIndex = Math.min(Math.max(0, index), Math.max(uris.length - 1, 0));

  const dismissY = useSharedValue(0);
  const zoomedSV = useSharedValue(false);

  const handleClose = useCallback(() => {
    dismissY.value = 0;
    setZoomed(false);
    zoomedSV.value = false;
    onClose?.();
  }, [onClose, dismissY, zoomedSV]);

  const setZoomedSafe = useCallback(
    (value) => {
      setZoomed(value);
      zoomedSV.value = value;
      if (value) {
        dismissY.value = withTiming(0);
      }
    },
    [dismissY, zoomedSV]
  );

  const goTo = useCallback(
    (next, animated = true) => {
      if (!uris.length) return;
      const clamped = Math.min(Math.max(0, next), uris.length - 1);
      setCurrent(clamped);
      setZoomedSafe(false);
      onIndexChange?.(clamped);
      requestAnimationFrame(() => {
        try {
          listRef.current?.scrollToIndex?.({ index: clamped, animated });
        } catch {
          listRef.current?.scrollToOffset?.({
            offset: clamped * SCREEN_W,
            animated,
          });
        }
      });
    },
    [uris.length, onIndexChange, setZoomedSafe]
  );

  useEffect(() => {
    if (!visible) return;
    dismissY.value = 0;
    setZoomedSafe(false);
    setCurrent(safeIndex);
    const t = setTimeout(() => goTo(safeIndex, false), 40);
    return () => clearTimeout(t);
  }, [visible, safeIndex, goTo, dismissY, setZoomedSafe]);

  const onMomentumEnd = useCallback(
    (e) => {
      const x = e.nativeEvent.contentOffset.x;
      const next = Math.round(x / SCREEN_W);
      if (next >= 0 && next < uris.length && next !== current) {
        setCurrent(next);
        setZoomedSafe(false);
        onIndexChange?.(next);
      }
    },
    [uris.length, current, onIndexChange, setZoomedSafe]
  );

  const getItemLayout = useCallback(
    (_d, i) => ({ length: SCREEN_W, offset: SCREEN_W * i, index: i }),
    []
  );

  // Swipe down (top → bottom) to dismiss when not zoomed.
  const dismissPan = Gesture.Pan()
    .enabled(!zoomed)
    .activeOffsetY(18)
    .failOffsetX([-28, 28])
    .onUpdate((e) => {
      if (zoomedSV.value) return;
      // Only drag downward
      dismissY.value = Math.max(0, e.translationY);
    })
    .onEnd((e) => {
      if (zoomedSV.value) {
        dismissY.value = withTiming(0);
        return;
      }
      const shouldClose =
        e.translationY > DISMISS_DISTANCE || e.velocityY > DISMISS_VELOCITY;
      if (shouldClose) {
        dismissY.value = withTiming(SCREEN_H, { duration: 180 }, (finished) => {
          if (finished) runOnJS(handleClose)();
        });
      } else {
        dismissY.value = withTiming(0, { duration: 160 });
      }
    });

  const sheetStyle = useAnimatedStyle(() => {
    const y = dismissY.value;
    const progress = interpolate(y, [0, SCREEN_H * 0.45], [0, 1], Extrapolation.CLAMP);
    const scale = interpolate(y, [0, SCREEN_H * 0.45], [1, 0.92], Extrapolation.CLAMP);
    return {
      transform: [{ translateY: y }, { scale }],
      opacity: interpolate(progress, [0, 1], [1, 0.55], Extrapolation.CLAMP),
    };
  });

  const backdropStyle = useAnimatedStyle(() => {
    const y = dismissY.value;
    const opacity = interpolate(y, [0, SCREEN_H * 0.4], [1, 0.25], Extrapolation.CLAMP);
    return { opacity };
  });

  if (!uris.length) return null;

  const hasPrev = current > 0;
  const hasNext = current < uris.length - 1;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <StatusBar barStyle="light-content" />
        <View style={{ flex: 1 }}>
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                bottom: 0,
                backgroundColor: '#000',
              },
              backdropStyle,
            ]}
          />

          <GestureDetector gesture={dismissPan}>
            <Animated.View style={[{ flex: 1 }, sheetStyle]}>
              <View
                style={{ paddingTop: insets.top + 8 }}
                className="absolute left-0 right-0 z-30 flex-row items-center justify-between px-4"
              >
                <Text className="text-base font-semibold text-white">
                  {current + 1} / {uris.length}
                </Text>
                <Pressable
                  onPress={handleClose}
                  hitSlop={12}
                  className="h-11 w-11 items-center justify-center rounded-full bg-white/20"
                >
                  <Ionicons name="close" size={26} color="#fff" />
                </Pressable>
              </View>

              {/* Drag handle hint */}
              {!zoomed ? (
                <View
                  style={{ top: insets.top + 52 }}
                  className="absolute left-0 right-0 z-20 items-center"
                >
                  <View className="h-1 w-10 rounded-full bg-white/35" />
                </View>
              ) : null}

              <FlatList
                ref={listRef}
                data={uris}
                keyExtractor={(item, i) => `${item}-${i}`}
                horizontal
                pagingEnabled
                bounces={false}
                decelerationRate="fast"
                showsHorizontalScrollIndicator={false}
                scrollEnabled={!zoomed}
                scrollEventThrottle={16}
                getItemLayout={getItemLayout}
                onMomentumScrollEnd={onMomentumEnd}
                onScrollToIndexFailed={(info) => {
                  setTimeout(() => {
                    listRef.current?.scrollToOffset?.({
                      offset: info.index * SCREEN_W,
                      animated: false,
                    });
                  }, 60);
                }}
                renderItem={({ item }) => (
                  <ZoomableImage uri={item} onZoomChange={setZoomedSafe} />
                )}
              />

              {uris.length > 1 && !zoomed ? (
                <>
                  <Pressable
                    onPress={() => hasPrev && goTo(current - 1)}
                    disabled={!hasPrev}
                    hitSlop={10}
                    style={{ top: SCREEN_H / 2 - 22, opacity: hasPrev ? 1 : 0.25 }}
                    className="absolute left-2 z-30 h-11 w-11 items-center justify-center rounded-full bg-white/20"
                  >
                    <Ionicons name="chevron-back" size={26} color="#fff" />
                  </Pressable>
                  <Pressable
                    onPress={() => hasNext && goTo(current + 1)}
                    disabled={!hasNext}
                    hitSlop={10}
                    style={{ top: SCREEN_H / 2 - 22, opacity: hasNext ? 1 : 0.25 }}
                    className="absolute right-2 z-30 h-11 w-11 items-center justify-center rounded-full bg-white/20"
                  >
                    <Ionicons name="chevron-forward" size={26} color="#fff" />
                  </Pressable>
                </>
              ) : null}

              {uris.length > 1 ? (
                <View
                  style={{ paddingBottom: insets.bottom + 16 }}
                  className="absolute bottom-0 left-0 right-0 z-30 flex-row items-center justify-center"
                >
                  {uris.map((_, i) => (
                    <Pressable
                      key={i}
                      onPress={() => goTo(i)}
                      hitSlop={8}
                      className="mx-1 h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: i === current ? '#FFA500' : 'rgba(255,255,255,0.4)',
                      }}
                    />
                  ))}
                </View>
              ) : null}

              {!zoomed ? (
                <Text
                  style={{ bottom: insets.bottom + (uris.length > 1 ? 40 : 20) }}
                  className="absolute left-0 right-0 z-20 px-6 text-center text-[11px] text-white/55"
                >
                  {uris.length > 1
                    ? 'Swipe down to close · Swipe left/right for next'
                    : 'Swipe down to close · Pinch to zoom'}
                </Text>
              ) : null}
            </Animated.View>
          </GestureDetector>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}
