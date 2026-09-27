import React from 'react';
import { View } from 'react-native';
import AppHeader from './AppHeader';
import ChatFab from './ChatFab';

/** Shared page chrome: website top bar + optional chat FAB */
export default function ScreenShell({ children, showChat = true }) {
  return (
    <View className="flex-1 bg-cream">
      <AppHeader />
      <View className="flex-1">{children}</View>
      {showChat ? <ChatFab /> : null}
    </View>
  );
}
