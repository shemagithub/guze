import './global.css';
import 'react-native-gesture-handler';
import React, { useRef } from 'react';
import { ActivityIndicator, StatusBar, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { AppProvider } from './src/contexts/AppContext';
import { CartProvider } from './src/contexts/CartContext';
import { WishlistProvider } from './src/contexts/WishlistContext';
import { SuccessProvider } from './src/contexts/SuccessContext';
import { AlertProvider } from './src/contexts/AlertContext';
import { NotificationProvider } from './src/contexts/NotificationContext';
import RootNavigator from './src/navigation/RootNavigator';
import { colors } from './src/theme/colors';

function BootGate({ children }) {
  const { booting } = useAuth();
  if (booting) {
    return (
      <View className="flex-1 items-center justify-center bg-cream">
        <ActivityIndicator size="large" color={colors.navy} />
      </View>
    );
  }
  return children;
}

export default function App() {
  const navigationRef = useRef(null);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.cream }}>
      <SafeAreaProvider>
        <AppProvider>
          <AuthProvider>
            <CartProvider>
              <WishlistProvider>
                <SuccessProvider>
                  <AlertProvider>
                    <NotificationProvider navigationRef={navigationRef}>
                      <BootGate>
                        <StatusBar barStyle="dark-content" backgroundColor={colors.cream} />
                        <RootNavigator navigationRef={navigationRef} />
                      </BootGate>
                    </NotificationProvider>
                  </AlertProvider>
                </SuccessProvider>
              </WishlistProvider>
            </CartProvider>
          </AuthProvider>
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
