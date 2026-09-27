# GUZE Kustomz Mobile App

React Native (Expo) + NativeWind (Tailwind) app for [GUZE Kustomz](https://guzekustomz.com).

## Backend

Points at production API:

- Origin: `https://b.guzekustomz.com`
- API: `https://b.guzekustomz.com/api`

Override with:

```bash
EXPO_PUBLIC_BACKEND_URL=https://b.guzekustomz.com
```

## Design

Matches the website brand:

- Cream `#FEF7DD`
- Navy `#333B8A` / `#2c2c6c`
- Gold `#ffb400`

## Features

- Home / hero, Store, Gallery, Cart, Wishlist
- Auth (login, register, verify, forgot password)
- Checkout + XentriPay browser payment
- Orders, addresses, returns, custom orders
- Bookings (PaintGuze / GuzeDance)
- Contact, About, Help, FAQ, Terms/Privacy
- International: multi-currency + EN / FR / RW languages
- Guest cart & wishlist synced on login

## Run

```bash
cd Guze_App
npm install
npx expo start
```

Then press `i` (iOS simulator), `a` (Android), or scan the QR code with Expo Go.

## Structure

```
Guze_App/
  App.js
  src/
    config/api.js
    contexts/   Auth, Cart, Wishlist, App (i18n/currency)
    screens/    All app screens
    navigation/ Tabs + stack
    components/
    i18n/
    theme/
    utils/
```
