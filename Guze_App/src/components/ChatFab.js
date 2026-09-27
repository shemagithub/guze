import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { storage } from '../utils/storage';
import { getBotReply, QUICK_TOPICS } from '../utils/chatbot/getBotReply';

const FAB_SIZE = 56;
const POS_KEY = 'guze_chat_fab_pos_v2';
const ORANGE = '#FFA500';
const NAVY = '#333B8A';
const CREAM = '#FEF7DD';
const EDGE = 8;
const GUZE_FAB = require('../../assets/brand/guze-fab-icon.png');
const GUZE_MARK = require('../../assets/brand/guze-mark-clear.png');

const WELCOME =
  'Hello! I\'m the official GUZE virtual assistant. GUZE helps you express your story through custom shoes, artwork, creative experiences, and art supplies.\n\n"Your step, your story."\n\nHow can I help you today?';

/**
 * Draggable Guze-mark chat FAB — drag to move, tap to open GUZE Assistant card.
 */
export default function ChatFab() {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const overlayRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState(QUICK_TOPICS.slice(0, 2));
  const [messages, setMessages] = useState([
    { id: 'welcome', role: 'bot', text: WELCOME, at: new Date() },
  ]);
  /** Window coords for modal close FAB (so card opens correctly after drag) */
  const [windowFab, setWindowFab] = useState(null);

  const win = Dimensions.get('window');
  const left = useSharedValue(EDGE);
  const top = useSharedValue(EDGE);
  const startLeft = useSharedValue(0);
  const startTop = useSharedValue(0);
  const scale = useSharedValue(1);
  const parentW = useSharedValue(win.width);
  const parentH = useSharedValue(win.height);
  const placed = useSharedValue(0);

  useEffect(() => {
    (async () => {
      try {
        const raw = await storage.getItem(POS_KEY);
        if (!raw) return;
        const pos = JSON.parse(raw);
        if (typeof pos?.left === 'number' && typeof pos?.top === 'number') {
          left.value = pos.left;
          top.value = pos.top;
          placed.value = 1;
        }
      } catch {
        /* keep defaults */
      }
    })();
  }, [left, top, placed]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => scrollRef.current?.scrollToEnd?.({ animated: true }), 80);
    return () => clearTimeout(t);
  }, [messages, open, loading, suggestions]);

  const savePos = useCallback((l, t) => {
    storage.setItem(POS_KEY, JSON.stringify({ left: l, top: t })).catch(() => {});
  }, []);

  const openChat = useCallback(() => {
    setOpen(true);
    setWindowFab(null);
    // Place close FAB using real window coords after open
    requestAnimationFrame(() => {
      overlayRef.current?.measureInWindow?.((ox, oy) => {
        setWindowFab({ x: ox + left.value, y: oy + top.value });
      });
    });
  }, [left, top]);

  const closeChat = useCallback(() => setOpen(false), []);

  const onOverlayLayout = (e) => {
    const { width, height } = e.nativeEvent.layout;
    parentW.value = width;
    parentH.value = height;

    if (placed.value === 0) {
      left.value = Math.max(EDGE, width - FAB_SIZE - 16);
      top.value = Math.max(EDGE, height - FAB_SIZE - 16);
      placed.value = 1;
    } else {
      left.value = Math.min(Math.max(EDGE, left.value), Math.max(EDGE, width - FAB_SIZE - EDGE));
      top.value = Math.min(Math.max(EDGE, top.value), Math.max(EDGE, height - FAB_SIZE - EDGE));
    }
  };

  // Pan only after real movement; Tap handles open
  const pan = Gesture.Pan()
    .minDistance(12)
    .onBegin(() => {
      startLeft.value = left.value;
      startTop.value = top.value;
      scale.value = withSpring(0.94, { damping: 15 });
    })
    .onUpdate((e) => {
      const maxL = Math.max(EDGE, parentW.value - FAB_SIZE - EDGE);
      const maxT = Math.max(EDGE, parentH.value - FAB_SIZE - EDGE);
      left.value = Math.min(Math.max(EDGE, startLeft.value + e.translationX), maxL);
      top.value = Math.min(Math.max(EDGE, startTop.value + e.translationY), maxT);
    })
    .onEnd(() => {
      scale.value = withSpring(1);
      runOnJS(savePos)(left.value, top.value);
    })
    .onFinalize(() => {
      scale.value = withSpring(1);
    });

  const tap = Gesture.Tap()
    .maxDistance(10)
    .onEnd(() => {
      runOnJS(openChat)();
    });

  // Tap first for open; if finger moves, Tap fails and Pan takes over
  const gesture = Gesture.Exclusive(tap, pan);

  const fabStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    left: left.value,
    top: top.value,
    width: FAB_SIZE,
    height: FAB_SIZE,
    transform: [{ scale: scale.value }],
  }));

  const stripMarkdown = (text) =>
    String(text || '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1');

  const send = (text) => {
    const q = String(text || input).trim();
    if (!q || loading) return;
    setInput('');
    setMessages((m) => [...m, { id: `u-${Date.now()}`, role: 'user', text: q, at: new Date() }]);
    setLoading(true);
    setSuggestions([]);

    setTimeout(() => {
      const reply = getBotReply(q);
      setMessages((m) => [
        ...m,
        {
          id: `b-${Date.now()}`,
          role: 'bot',
          text: stripMarkdown(reply.text),
          at: new Date(),
        },
      ]);
      setSuggestions((reply.suggestions || QUICK_TOPICS).slice(0, 4));
      setLoading(false);
    }, 400);
  };

  const canSend = Boolean(input.trim()) && !loading;

  // Place chat card on screen; prefer above FAB when we have window coords
  const cardW = Math.min(360, win.width - 24);
  const cardH = 440;
  let cardLeft = Math.max(12, (win.width - cardW) / 2);
  let cardBottom = Math.max(insets.bottom, 12) + FAB_SIZE + 24;
  if (windowFab) {
    const preferAbove = windowFab.y > cardH + 80;
    cardLeft = Math.min(
      Math.max(12, windowFab.x + FAB_SIZE / 2 - cardW / 2),
      win.width - cardW - 12
    );
    if (preferAbove) {
      cardBottom = Math.max(12, win.height - windowFab.y + 12);
    } else {
      cardBottom = Math.max(
        12,
        win.height - Math.min(windowFab.y + FAB_SIZE + cardH + 12, win.height - 12)
      );
    }
    cardBottom = Math.min(cardBottom, win.height - cardH - Math.max(insets.top, 12) - 12);
  }

  const closeFabStyle = windowFab
    ? { left: windowFab.x, top: windowFab.y }
    : {
        right: 16,
        bottom: Math.max(insets.bottom, 12) + 8,
      };

  return (
    <View
      ref={overlayRef}
      pointerEvents="box-none"
      onLayout={onOverlayLayout}
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        zIndex: 100,
        elevation: 100,
      }}
    >
      <GestureDetector gesture={gesture}>
        <Animated.View
          style={[
            fabStyle,
            {
              borderRadius: FAB_SIZE / 2,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: CREAM,
              borderWidth: 2,
              borderColor: NAVY,
              shadowColor: '#333B8A',
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.28,
              shadowRadius: 10,
              elevation: 16,
              zIndex: 101,
              overflow: 'hidden',
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Open GUZE Assistant — drag to move"
        >
          <Image
            source={GUZE_FAB}
            style={{ width: FAB_SIZE - 4, height: FAB_SIZE - 4, borderRadius: (FAB_SIZE - 4) / 2 }}
            contentFit="cover"
          />
        </Animated.View>
      </GestureDetector>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={closeChat}
        statusBarTranslucent
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <Pressable
            onPress={closeChat}
            style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.15)' }}
          />

          <View
            pointerEvents="box-none"
            style={{
              position: 'absolute',
              left: cardLeft,
              bottom: cardBottom,
              width: cardW,
            }}
          >
            <View
              style={{
                width: cardW,
                height: cardH,
                backgroundColor: '#fff',
                borderRadius: 20,
                borderWidth: 1,
                borderColor: '#E5E7EB',
                overflow: 'hidden',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 12 },
                shadowOpacity: 0.22,
                shadowRadius: 24,
                elevation: 16,
              }}
            >
              <View
                style={{
                  backgroundColor: ORANGE,
                  paddingHorizontal: 16,
                  paddingVertical: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: '#fff',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                    overflow: 'hidden',
                  }}
                >
                  <Image source={GUZE_MARK} style={{ width: 22, height: 22 }} contentFit="contain" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#fff', fontSize: 14, fontWeight: '600' }}>
                    GUZE Assistant
                  </Text>
                  <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 12 }}>
                    Your step, your story.
                  </Text>
                </View>
                <Pressable onPress={closeChat} hitSlop={12} style={{ padding: 4 }}>
                  <Ionicons name="close" size={20} color="#fff" />
                </Pressable>
              </View>

              <ScrollView
                ref={scrollRef}
                style={{ flex: 1, backgroundColor: '#F9FAFB' }}
                contentContainerStyle={{ padding: 16 }}
                keyboardShouldPersistTaps="handled"
              >
                {messages.map((m) => {
                  const isBot = m.role === 'bot';
                  return (
                    <View
                      key={m.id}
                      style={{
                        marginBottom: 12,
                        alignItems: isBot ? 'flex-start' : 'flex-end',
                      }}
                    >
                      <View
                        style={{
                          maxWidth: '88%',
                          borderRadius: 16,
                          borderBottomLeftRadius: isBot ? 4 : 16,
                          borderBottomRightRadius: isBot ? 16 : 4,
                          paddingHorizontal: 12,
                          paddingVertical: 10,
                          backgroundColor: isBot ? '#F3F4F6' : ORANGE,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 14,
                            lineHeight: 20,
                            color: isBot ? '#1F2937' : '#fff',
                          }}
                        >
                          {m.text}
                        </Text>
                      </View>
                    </View>
                  );
                })}
                {loading ? (
                  <Text style={{ fontSize: 14, color: '#6B7280' }}>
                    GUZE Assistant is typing...
                  </Text>
                ) : null}
              </ScrollView>

              {!loading && suggestions.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ backgroundColor: '#F9FAFB', maxHeight: 48 }}
                  contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 10 }}
                  keyboardShouldPersistTaps="handled"
                >
                  {suggestions.map((topic) => (
                    <Pressable
                      key={topic}
                      onPress={() => send(topic)}
                      style={{
                        marginRight: 8,
                        borderRadius: 999,
                        borderWidth: 1,
                        borderColor: 'rgba(255,165,0,0.45)',
                        backgroundColor: CREAM,
                        paddingHorizontal: 12,
                        paddingVertical: 7,
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '500', color: NAVY }}>
                        {topic}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderTopWidth: 1,
                  borderTopColor: '#E5E7EB',
                  backgroundColor: '#fff',
                  paddingHorizontal: 12,
                  paddingVertical: 12,
                }}
              >
                <TextInput
                  value={input}
                  onChangeText={setInput}
                  placeholder="Ask about orders, custom shoes, delivery..."
                  placeholderTextColor="#9CA3AF"
                  editable={!loading}
                  style={{
                    flex: 1,
                    marginRight: 8,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: '#D1D5DB',
                    paddingHorizontal: 14,
                    paddingVertical: 10,
                    fontSize: 14,
                    color: '#111827',
                  }}
                  onSubmitEditing={() => send()}
                  returnKeyType="send"
                />
                <Pressable
                  onPress={() => send()}
                  disabled={!canSend}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: canSend ? ORANGE : '#D1D5DB',
                  }}
                >
                  <Ionicons name="send" size={18} color="#fff" />
                </Pressable>
              </View>
            </View>
          </View>

          {/* Close FAB stays where you dragged */}
          <Pressable
            onPress={closeChat}
            accessibilityLabel="Close chat"
            style={[
              {
                position: 'absolute',
                width: FAB_SIZE,
                height: FAB_SIZE,
                borderRadius: FAB_SIZE / 2,
                backgroundColor: CREAM,
                borderWidth: 2,
                borderColor: NAVY,
                alignItems: 'center',
                justifyContent: 'center',
                elevation: 20,
                shadowColor: '#333B8A',
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.3,
                shadowRadius: 10,
                overflow: 'hidden',
              },
              closeFabStyle,
            ]}
          >
            <View
              style={{
                ...StyleSheet.absoluteFillObject,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(254,247,221,0.92)',
              }}
            >
              <Ionicons name="close" size={28} color={NAVY} />
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
