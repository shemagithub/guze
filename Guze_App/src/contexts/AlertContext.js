import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../theme/colors';

const AlertContext = createContext(null);

const LOGO = require('../../assets/brand/guze-mark-clear.png');

/** Imperative bridge so non-hook code can call showAlert like Alert.alert */
let alertHandler = null;

/**
 * Drop-in replacement for React Native Alert.alert.
 * showAlert(title, message?, buttons?)
 */
export function showAlert(title, message = '', buttons) {
  if (typeof alertHandler === 'function') {
    alertHandler(title, message, buttons);
    return;
  }
  console.warn('showAlert called before AlertProvider mounted:', title);
}

const SUCCESS_TITLES = new Set([
  'success',
  'successful',
  'sent',
  'done',
  'verified',
  'submitted',
  'booked',
  'updated',
  'order created',
]);

const ERROR_TITLES = new Set(['error', 'failed', 'sold out']);

function inferVariant(title, message, buttons) {
  const t = String(title || '').trim().toLowerCase();
  const m = String(message || '').trim().toLowerCase();
  const hasDestructive = (buttons || []).some((b) => b?.style === 'destructive');
  if (hasDestructive) return 'confirm';
  if (SUCCESS_TITLES.has(t) || t.includes('success') || t.startsWith('approve')) return 'success';
  if (
    ERROR_TITLES.has(t) ||
    t.includes('error') ||
    t.includes('fail') ||
    m.includes('failed') ||
    m.includes('could not') ||
    m.includes('invalid')
  ) {
    return 'error';
  }
  if ((buttons || []).length > 1) return 'confirm';
  return 'info';
}

function normalizeButtons(buttons) {
  if (!Array.isArray(buttons) || buttons.length === 0) {
    return [{ text: 'OK', style: 'default' }];
  }
  return buttons.map((b) => ({
    text: b?.text || 'OK',
    style: b?.style || 'default',
    onPress: b?.onPress,
  }));
}

function VariantIcon({ variant }) {
  if (variant === 'success') {
    return (
      <View
        style={{
          width: 88,
          height: 88,
          borderRadius: 44,
          backgroundColor: colors.cream,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 3,
          borderColor: colors.border,
          overflow: 'hidden',
        }}
      >
        <Image source={LOGO} style={{ width: 64, height: 64 }} contentFit="contain" />
      </View>
    );
  }

  const map = {
    error: { bg: '#FEE2E2', border: '#FECACA', icon: 'alert-circle', color: colors.danger },
    confirm: { bg: colors.peach, border: colors.border, icon: 'help-circle', color: colors.navyDeep },
    info: { bg: colors.cream, border: colors.border, icon: 'information-circle', color: colors.navy },
  };
  const s = map[variant] || map.info;

  return (
    <View
      style={{
        width: 88,
        height: 88,
        borderRadius: 44,
        backgroundColor: s.bg,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 3,
        borderColor: s.border,
      }}
    >
      <Ionicons name={s.icon} size={42} color={s.color} />
    </View>
  );
}

function AlertButton({ button, index, total, onPress }) {
  const style = button.style || 'default';
  const isCancel = style === 'cancel';
  const isDestructive = style === 'destructive';
  const isPrimary = !isCancel && (index === total - 1 || total === 1);

  let bg = colors.navyDeep;
  let textColor = colors.white;
  let borderColor = 'transparent';
  let borderWidth = 0;

  if (isCancel) {
    bg = colors.cream;
    textColor = colors.navyDeep;
    borderColor = colors.border;
    borderWidth = 1.5;
  } else if (isDestructive) {
    bg = colors.danger;
    textColor = colors.white;
  } else if (isPrimary && total > 1) {
    bg = colors.storeOrange;
    textColor = colors.cream;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={{
        flex: total > 1 ? 1 : undefined,
        width: total === 1 ? '100%' : undefined,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 16,
        paddingVertical: 14,
        paddingHorizontal: 12,
        backgroundColor: bg,
        borderWidth,
        borderColor,
        shadowColor: isCancel ? 'transparent' : '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: isCancel ? 0 : 0.16,
        shadowRadius: 8,
        elevation: isCancel ? 0 : 3,
      }}
    >
      <Text
        style={{
          color: textColor,
          fontSize: 15,
          fontWeight: '700',
          textAlign: 'center',
        }}
        numberOfLines={1}
      >
        {button.text}
      </Text>
    </Pressable>
  );
}

function AlertSheet({ visible, title, message, buttons, onDismiss }) {
  const scale = useSharedValue(0.86);
  const opacity = useSharedValue(0);
  const iconScale = useSharedValue(0.6);
  const variant = inferVariant(title, message, buttons);
  const actions = normalizeButtons(buttons);

  React.useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, { duration: 180 });
      scale.value = withSpring(1, { damping: 16, stiffness: 180 });
      iconScale.value = withSequence(
        withTiming(1.1, { duration: 260, easing: Easing.out(Easing.cubic) }),
        withSpring(1, { damping: 12, stiffness: 200 })
      );
    } else {
      opacity.value = 0;
      scale.value = 0.86;
      iconScale.value = 0.6;
    }
  }, [visible, opacity, scale, iconScale]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: opacity.value * 0.48,
  }));

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }, { translateY: (1 - scale.value) * 40 }],
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }],
  }));

  const handlePress = (btn) => {
    onDismiss();
    // Defer so modal can close before navigation / side effects
    requestAnimationFrame(() => {
      setTimeout(() => btn?.onPress?.(), 40);
    });
  };

  if (!visible) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={() => {
        const cancel = actions.find((b) => b.style === 'cancel') || actions[actions.length - 1];
        handlePress(cancel);
      }}
      statusBarTranslucent
    >
      <View style={{ flex: 1, justifyContent: 'flex-end', justifyContent: 'flex-end' }}>
        <Pressable
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
          onPress={() => {
            const cancel = actions.find((b) => b.style === 'cancel');
            if (cancel) handlePress(cancel);
          }}
        >
          <Animated.View
            style={[
              { flex: 1, backgroundColor: '#000' },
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
              backgroundColor: colors.white,
              paddingHorizontal: 24,
              paddingTop: 30,
              paddingBottom: 22,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: colors.border,
              shadowColor: colors.navyDeep,
              shadowOffset: { width: 0, height: 16 },
              shadowOpacity: 0.2,
              shadowRadius: 28,
              elevation: 18,
            },
            cardStyle,
          ]}
        >
          {/* Soft brand wash */}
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
              backgroundColor: colors.creamSoft,
              opacity: 0.85,
            }}
          />

          <Animated.View style={[{ marginBottom: 16 }, iconStyle]}>
            <VariantIcon variant={variant} />
          </Animated.View>

          <Text
            style={{
              marginBottom: 8,
              textAlign: 'center',
              fontSize: 22,
              fontWeight: '800',
              color: colors.navyDeep,
              letterSpacing: 0.2,
            }}
          >
            {title || 'Notice'}
          </Text>

          {message ? (
            <Text
              style={{
                marginBottom: 22,
                paddingHorizontal: 6,
                textAlign: 'center',
                fontSize: 15,
                lineHeight: 22,
                color: colors.muted,
              }}
            >
              {message}
            </Text>
          ) : (
            <View style={{ marginBottom: 18 }} />
          )}

          <View
            style={{
              flexDirection: actions.length > 1 ? 'row' : 'column',
              width: '100%',
              gap: 10,
            }}
          >
            {actions.map((btn, i) => (
              <AlertButton
                key={`${btn.text}-${i}`}
                button={btn}
                index={i}
                total={actions.length}
                onPress={() => handlePress(btn)}
              />
            ))}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

export function AlertProvider({ children }) {
  const [state, setState] = useState({
    visible: false,
    title: '',
    message: '',
    buttons: undefined,
  });
  const queueRef = useRef([]);
  const showingRef = useRef(false);

  const presentNext = useCallback(() => {
    if (showingRef.current) return;
    const next = queueRef.current.shift();
    if (!next) return;
    showingRef.current = true;
    setState({
      visible: true,
      title: next.title,
      message: next.message,
      buttons: next.buttons,
    });
  }, []);

  const hide = useCallback(() => {
    setState((s) => ({ ...s, visible: false }));
    showingRef.current = false;
    // Present next queued alert after close animation settles
    setTimeout(() => presentNext(), 220);
  }, [presentNext]);

  const enqueue = useCallback(
    (title, message, buttons) => {
      queueRef.current.push({
        title: title == null ? '' : String(title),
        message: message == null ? '' : String(message),
        buttons,
      });
      presentNext();
    },
    [presentNext]
  );

  React.useEffect(() => {
    alertHandler = enqueue;
    return () => {
      if (alertHandler === enqueue) alertHandler = null;
    };
  }, [enqueue]);

  const value = useMemo(
    () => ({
      showAlert: enqueue,
      hide,
    }),
    [enqueue, hide]
  );

  return (
    <AlertContext.Provider value={value}>
      {children}
      <AlertSheet
        visible={state.visible}
        title={state.title}
        message={state.message}
        buttons={state.buttons}
        onDismiss={hide}
      />
    </AlertContext.Provider>
  );
}

export function useAlert() {
  const ctx = useContext(AlertContext);
  if (!ctx) throw new Error('useAlert must be used within AlertProvider');
  return ctx;
}
