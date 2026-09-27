import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { colors } from '../theme/colors';
import GuzeTabBar from '../components/GuzeTabBar';

import HomeScreen from '../screens/HomeScreen';
import StoreScreen from '../screens/StoreScreen';
import GalleryScreen from '../screens/GalleryScreen';
import CartScreen from '../screens/CartScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ProductDetailScreen from '../screens/ProductDetailScreen';
import ArtworkDetailScreen from '../screens/ArtworkDetailScreen';
import WishlistScreen from '../screens/WishlistScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import VerifyEmailScreen from '../screens/VerifyEmailScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import CheckoutScreen from '../screens/CheckoutScreen';
import ChoosePaymentMethodScreen from '../screens/ChoosePaymentMethodScreen';
import OrdersScreen from '../screens/OrdersScreen';
import OrderDetailScreen from '../screens/OrderDetailScreen';
import AddressesScreen from '../screens/AddressesScreen';
import BookScreen from '../screens/BookScreen';
import CustomOrderScreen from '../screens/CustomOrderScreen';
import ContactScreen from '../screens/ContactScreen';
import AboutScreen from '../screens/AboutScreen';
import HelpScreen from '../screens/HelpScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ServicesScreen from '../screens/ServicesScreen';
import SearchScreen from '../screens/SearchScreen';
import FaqScreen from '../screens/FaqScreen';
import LegalScreen from '../screens/LegalScreen';
import ReturnsScreen from '../screens/ReturnsScreen';
import ChangePasswordScreen from '../screens/ChangePasswordScreen';
import PaymentReturnScreen from '../screens/PaymentReturnScreen';
import ComingSoonScreen from '../screens/ComingSoonScreen';
import PrintScreen from '../screens/PrintScreen';
import LoginHistoryScreen from '../screens/LoginHistoryScreen';
import CustomOrderPayScreen from '../screens/CustomOrderPayScreen';
import GuzeQuillScreen from '../screens/GuzeQuillScreen';
import GuzeQuillGalleryScreen from '../screens/GuzeQuillGalleryScreen';
import GuzeQuillCreateScreen from '../screens/GuzeQuillCreateScreen';
import NotificationsScreen from '../screens/NotificationsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <GuzeTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 0,
          shadowOpacity: 0,
        },
      }}
    >
      <Tab.Screen name="HomeTab" component={HomeScreen} />
      <Tab.Screen name="ServicesTab" component={ServicesScreen} />
      <Tab.Screen name="GalleryTab" component={GalleryScreen} />
      <Tab.Screen name="StoreTab" component={StoreScreen} />
      <Tab.Screen name="ContactTab" component={ContactScreen} />
    </Tab.Navigator>
  );
}

export default function RootNavigator({ navigationRef }) {
  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.cream },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
        <Stack.Screen name="ArtworkDetail" component={ArtworkDetailScreen} />
        <Stack.Screen name="Print" component={PrintScreen} />
        <Stack.Screen name="Cart" component={CartScreen} />
        <Stack.Screen name="Wishlist" component={WishlistScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="VerifyEmail" component={VerifyEmailScreen} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        <Stack.Screen name="Checkout" component={CheckoutScreen} />
        <Stack.Screen name="ChoosePayment" component={ChoosePaymentMethodScreen} />
        <Stack.Screen name="Orders" component={OrdersScreen} />
        <Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
        <Stack.Screen name="Addresses" component={AddressesScreen} />
        <Stack.Screen name="Book" component={BookScreen} />
        <Stack.Screen name="CustomOrder" component={CustomOrderScreen} />
        <Stack.Screen name="CustomOrderPay" component={CustomOrderPayScreen} />
        <Stack.Screen name="Contact" component={ContactScreen} />
        <Stack.Screen name="About" component={AboutScreen} />
        <Stack.Screen name="Help" component={HelpScreen} />
        <Stack.Screen name="Faq" component={FaqScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="Services" component={ServicesScreen} />
        <Stack.Screen name="Search" component={SearchScreen} />
        <Stack.Screen name="Returns" component={ReturnsScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
        <Stack.Screen name="LoginHistory" component={LoginHistoryScreen} />
        <Stack.Screen name="PaymentReturn" component={PaymentReturnScreen} />
        <Stack.Screen name="ComingSoon" component={ComingSoonScreen} />
        <Stack.Screen name="GuzeQuill" component={GuzeQuillScreen} />
        <Stack.Screen name="GuzeQuillGallery" component={GuzeQuillGalleryScreen} />
        <Stack.Screen name="GuzeQuillCreate" component={GuzeQuillCreateScreen} />
        <Stack.Screen name="Terms" component={LegalScreen} initialParams={{ type: 'terms' }} />
        <Stack.Screen name="Privacy" component={LegalScreen} initialParams={{ type: 'privacy' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
