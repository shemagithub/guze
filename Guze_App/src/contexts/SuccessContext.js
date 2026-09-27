import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const SuccessContext = createContext(null);

const LOGO = require('../../assets/brand/guze-mark-clear.png');

/**
 * Branded success sheet — Guze logo instead of green check.
 * Matches the attached “Successful / Done” modal UI.
 */
function SuccessSheet({ visible, title, message, onDone }) {
  const scale = useSharedValue(0.86);
  const opacity = useSharedValue(0);
  const logoScale = useSharedValue(0.6);

  React.useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, { duration: 180 });
      scale.value = withSpring(1, { damping: 16, stiffness: 180 });
      logoScale.value = withSequence(
        withTiming(1.12, { duration: 280, easing: Easing.out(Easing.cubic) }),
        withSpring(1, { damping: 12, stiffness: 200 })
      );
    } else {
      opacity.value = 0;
      scale.value = 0.86;
      logoScale.value = 0.6;
    }
  }, [visible, opacity, scale, logoScale]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: opacity.value * 0.45,
  }));

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }, { translateY: (1 - scale.value) * 40 }],
  }));

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
  }));

  if (!visible) return null;

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onDone} statusBarTranslucent>
      <View className="flex-1 justify-end">
        <Pressable className="absolute inset-0" onPress={onDone}>
          <Animated.View
            style={[
              {
                flex: 1,
                backgroundColor: '#000',
              },
              backdropStyle,
            ]}
          />
        </Pressable>

        <Animated.View
          style={[
            {
              marginHorizontal: 18,
              marginBottom: 36,
              borderRadius: 28,
              backgroundColor: '#FFFFFF',
              paddingHorizontal: 28,
              paddingTop: 32,
              paddingBottom: 24,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: '#E8DFC8',
              shadowColor: '#2c2c6c',
              shadowOffset: { width: 0, height: 16 },
              shadowOpacity: 0.2,
              shadowRadius: 28,
              elevation: 18,
            },
            cardStyle,
          ]}
        >
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: 120,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              backgroundColor: '#fef8e7',
              opacity: 0.85,
            }}
          />

          <Animated.View
            style={[
              {
                width: 88,
                height: 88,
                borderRadius: 44,
                backgroundColor: '#FEF7DD',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 18,
                borderWidth: 3,
                borderColor: '#E8DFC8',
                overflow: 'hidden',
              },
              logoStyle,
            ]}
          >
            <Image
              source={LOGO}
              style={{ width: 64, height: 64 }}
              contentFit="contain"
            />
          </Animated.View>

          <Text
            style={{
              marginBottom: 8,
              textAlign: 'center',
              fontSize: 22,
              fontWeight: '800',
              color: '#2c2c6c',
              letterSpacing: 0.2,
            }}
          >
            {title || 'Successful'}
          </Text>
          <Text
            style={{
              marginBottom: 22,
              paddingHorizontal: 6,
              textAlign: 'center',
              fontSize: 15,
              lineHeight: 22,
              color: '#6B7280',
            }}
          >
            {message || 'Your action completed successfully.'}
          </Text>

          <Pressable
            onPress={onDone}
            style={{
              width: '100%',
              alignItems: 'center',
              borderRadius: 16,
              paddingVertical: 14,
              backgroundColor: '#2c2c6c',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.16,
              shadowRadius: 8,
              elevation: 3,
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF' }}>Done</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

export function SuccessProvider({ children }) {
  const [state, setState] = useState({
    visible: false,
    title: 'Successful',
    message: '',
  });
  const timerRef = useRef(null);

  const hide = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setState((s) => ({ ...s, visible: false }));
  }, []);

  const showSuccess = useCallback(
    ({ title = 'Successful', message = '', autoHideMs = 0 } = {}) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setState({ visible: true, title, message });
      if (autoHideMs > 0) {
        timerRef.current = setTimeout(() => {
          hide();
        }, autoHideMs);
      }
    },
    [hide]
  );

  const showAddedToCart = useCallback(
    (extra = '') => {
      showSuccess({
        title: 'Successful',
        message: extra || 'Your item was successfully added to cart.',
      });
    },
    [showSuccess]
  );

  const showAddedToWishlist = useCallback(
    (extra = '') => {
      showSuccess({
        title: 'Successful',
        message: extra || 'Your item was successfully added to wishlist.',
      });
    },
    [showSuccess]
  );

  const showRemovedFromWishlist = useCallback(() => {
    showSuccess({
      title: 'Successful',
      message: 'Item removed from your wishlist.',
    });
  }, [showSuccess]);

  const showCartUpdated = useCallback(() => {
    showSuccess({
      title: 'Successful',
      message: 'Your cart quantity was updated successfully.',
    });
  }, [showSuccess]);

  const value = useMemo(
    () => ({
      showSuccess,
      showAddedToCart,
      showAddedToWishlist,
      showRemovedFromWishlist,
      showCartUpdated,
      hide,
    }),
    [
      showSuccess,
      showAddedToCart,
      showAddedToWishlist,
      showRemovedFromWishlist,
      showCartUpdated,
      hide,
    ]
  );

  return (
    <SuccessContext.Provider value={value}>
      {children}
      <SuccessSheet
        visible={state.visible}
        title={state.title}
        message={state.message}
        onDone={hide}
      />
    </SuccessContext.Provider>
  );
}

export function useSuccess() {
  const ctx = useContext(SuccessContext);
  if (!ctx) throw new Error('useSuccess must be used within SuccessProvider');
  return ctx;
}
