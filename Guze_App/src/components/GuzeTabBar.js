import React from 'react';
import BottomNav, { TAB_ITEMS } from './BottomNav';

/**
 * React Navigation tabBar adapter — same UI as stack Screen bottom nav.
 * Passes the focused route name so the active label always updates on tap.
 */
export default function GuzeTabBar({ state, navigation }) {
  const active = state.routes[state.index]?.name;
  const known = TAB_ITEMS.some((t) => t.name === active) ? active : undefined;
  return <BottomNav activeTab={known} tabNavigation={navigation} />;
}
