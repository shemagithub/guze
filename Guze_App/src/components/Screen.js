import React from 'react';
import { View } from 'react-native';
import AppHeader from './AppHeader';
import ChatFab from './ChatFab';
import BottomNav from './BottomNav';

/**
 * Screen shell matching website layout:
 * always-on Guze navbar + cream body + optional chat FAB + bottom tabs on stack screens.
 */
export default function Screen({
  children,
  showChat = true,
  showTabs = false,
  hideHeader = false,
  className = '',
}) {
  return (
    <View className={`flex-1 bg-cream ${className}`}>
      {!hideHeader ? <AppHeader /> : null}
      <View className="flex-1">{children}</View>
      {showTabs ? <BottomNav /> : null}
      {/* Chat last so it paints/receives touches above tab chrome */}
      {showChat ? <ChatFab /> : null}
    </View>
  );
}
