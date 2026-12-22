# Ecommerce Mobile

[![CI](https://github.com/arditvezaj/ecommerce-app/actions/workflows/ci.yml/badge.svg)](https://github.com/arditvezaj/ecommerce-app/actions/workflows/ci.yml)

The customer shopping app for an ecommerce platform, built with React Native, Expo and TypeScript. It is one part of a three-part system: this mobile app for shoppers, a Next.js admin dashboard for staff, and a NestJS REST API behind both.

> **Status: early development.** The home screen layout (search, category filters and product cards) is built with placeholder data. The Profile tab is still the Expo starter screen. The app is not connected to the API yet.

## What's built so far

- **Tab navigation** with Expo Router (file-based routing): Home and Profile tabs with Ionicons and haptic feedback on tab presses
- **Home screen**
  - Search input (`components/atoms/SearchInput.tsx`)
  - Horizontal category filter list (`components/molecules/FilterItem.tsx`)
  - Product card list (`components/molecules/CardItem.tsx`)
- **Light and dark mode** through a shared color palette (`constants/Colors.ts`) and the `useColorScheme` hook
- **Atomic component structure:** atoms → molecules, so small UI pieces are reused across screens

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | React Native + Expo |
| Language | TypeScript |
| Navigation | Expo Router (bottom tabs) |
| Icons | `@expo/vector-icons` (Ionicons) |
| Images | `expo-image` |
| Linting | ESLint (`eslint-config-expo`) |

## Project structure

```
app/
  (tabs)/
    _layout.tsx     # Bottom tab navigator (Home, Profile)
    index.tsx       # Home: search, category filters, product cards
    profile.tsx     # Profile (starter screen, to be replaced)
  _layout.tsx       # Root layout and theme provider
  +not-found.tsx    # Fallback route
components/
  atoms/            # Smallest UI pieces (SearchInput)
  molecules/        # Composed pieces (CardItem, FilterItem)
  ui/               # Platform-specific helpers (tab bar background, icons)
constants/          # Colors and theme values
hooks/              # useColorScheme, useThemeColor
assets/             # Fonts and images
```

## Getting started

Requirements: Node.js 18 or newer, and the Expo Go app on a phone or an Android/iOS simulator.

```bash
npm install
npx expo start
```

Then scan the QR code with Expo Go, or press `a` for Android, `i` for iOS, or `w` for web.

| Script | What it does |
| --- | --- |
| `npm start` | Starts the Expo dev server |
| `npm run android` | Opens the app on an Android emulator |
| `npm run ios` | Opens the app on an iOS simulator |
| `npm run web` | Runs the app in the browser |
| `npm run lint` | Runs ESLint |

## Roadmap

- [ ] Connect to the store API: product catalog, categories and search
- [ ] Product details screen
- [ ] Cart and checkout
- [ ] Customer sign-up, sign-in and secure token storage
- [ ] Order history, wishlist and saved addresses
- [ ] Profile screen to replace the Expo starter
- [ ] Push notifications for order updates
- [ ] Screenshots and a demo build in this README

## License

MIT
