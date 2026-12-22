# Ecommerce Mobile

[![CI](https://github.com/arditvezaj/ecommerce-app/actions/workflows/ci.yml/badge.svg)](https://github.com/arditvezaj/ecommerce-app/actions/workflows/ci.yml)

The mobile app of an ecommerce platform, built with React Native, Expo (SDK 58)
and TypeScript. It is one part of a three-part system: this app for shoppers,
with a staff mode, a Next.js admin dashboard, and a NestJS REST API behind both.

The shop uses the `/store/*` API of
[`ecommerce-backend`](../ecommerce-backend) (see its `docs/mobile-integration.md`).

## Run it

```bash
npm install
npx expo start
```

The app uses the public backend, so you don't need to run one yourself. Its data
is real: orders, reviews and account changes made in the app are saved there.
Sign in with your own account, or create one in the app. Staff mode needs a
staff account.

| Script | What it does |
| --- | --- |
| `npm start` | Starts the Expo dev server |
| `npm run android` | Opens the app on an Android emulator |
| `npm run ios` | Opens the app on an iOS simulator |
| `npm run web` | Runs the app in the browser |
| `npm run lint` | Runs ESLint |

## Pointing the app at the API

`.env` points the app at the public backend,
`https://ecommerce-backend-m6w7.onrender.com`. To use another server, set it in
`.env.local`, which is not committed:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.20:4000
```

For a backend on your computer (`pnpm start:dev` in `ecommerce-backend`), leave
the value empty (`EXPO_PUBLIC_API_URL=`). The app then calls port 4000 on the
machine that runs Metro, so a phone on the same Wi-Fi reaches it, and web uses
`http://localhost:4000`.

Restart `npx expo start` after changing it. For Expo web, the backend's
`CORS_ORIGIN` must list the web origin (for example `http://localhost:8081`).

## Google and Apple sign-in

The buttons show only when the backend's `/store/config` allows the method in
`socialLogin`. They need a **development build** (`npx expo run:android`,
`npx expo run:ios` or EAS Build): Expo Go and web don't show them.

| Where | Variable | Value |
| --- | --- | --- |
| App `.env.local` | `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Google OAuth client id of type Web |
| App `.env.local` | `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | Google OAuth client id of type iOS; `app.config.js` also needs it at build time |
| Backend | `GOOGLE_CLIENT_IDS` | The Google client ids, comma-separated |
| Backend | `APPLE_CLIENT_IDS` | The iOS bundle id |

Rebuild after changing the iOS client id. In Google Cloud, also add an Android
OAuth client with the package name and the signing certificate's SHA-1.
On iOS, Google is offered only together with Apple, as App Store rules ask.

## What's where

| Path | Contents |
| --- | --- |
| `app/` | Screens (Expo Router). Tabs: Home, Shop, Wishlist, Cart, Account. |
| `lib/api/` | Typed API client (`client.ts`: auth headers, single-flight token refresh, errors) and every store endpoint (`store.ts`) and staff endpoint (`staff.ts`). |
| `lib/i18n/` | All texts in Albanian, English, German and Serbian. |
| `providers/` | `StaffProvider` (staff session and `can(module, action)`), `AuthProvider` (session in SecureStore, sign-in/out, guest-cart merge, push registration) and `CartProvider` (one cart API for guests and signed-in customers). |
| `components/staff/` | Staff mode parts: scanner, work queues, order parcels and payments. |
| `constants/theme.ts` | Design tokens: light/dark colors, spacing, radius, type ramp, shadows. |
| `components/ui/` | Shared UI: `Text`, `Button`, `TextField`, `Price`, `Chip`, list rows, empty/error/loading states. |

## Notes

- **Guest cart:** shoppers can add to the cart without an account. The lines
  are stored on the device and merged into the server cart when they sign in.
- **Push notifications** need a development build and an EAS project id
  (`eas init`). In Expo Go, on simulators, and on web, the app skips push
  registration; in-app notifications still work.
- **Invoices:** orders placed in the app show an Invoice row on the order
  screen. Tapping it asks the API for a 5-minute signed link and opens the PDF
  in the in-app browser. The row is hidden for orders
  without an invoice.
- **Card payments (Stripe):** payment methods with `provider: "stripe"` are
  paid with the Stripe Payment Sheet right after the order is created. If the
  customer dismisses it or the card is declined, the order stays unpaid and
  its screen offers "Pay now". The sheet is native only, so web hides card
  methods. The publishable key comes with each payment session, so the app
  needs no Stripe configuration of its own.
- **Guest checkout:** signed-out shoppers can check out from the cart. The
  order's access token is kept on the device (Account → Guest orders) until
  they sign in with the same email, when the server moves the orders into
  their account.
- **Password reset and email verification:** sign-in has "Forgot password?".
  Unverified customers see a banner on Account. Both flows accept the 6-digit
  code from the email or its link (`agmarket://reset-password?token=…`,
  `agmarket://verify-email?token=…`).

- **Terms:** sign-up sends the version of the page `terms`. When that page gets
  a newer version, signed-in customers are asked again. Without the page nothing
  is asked.
- **Gift cards and points:** checkout shows the amount left to pay. When nothing
  is left, the payment sheet is skipped. Points need an account and loyalty
  turned on in the backend's settings.
- **Returns:** guests can request returns from their order, but can't add photos.
- **Offline:** with a stored session, the app opens with the last known profile.

## Staff mode

For managers, workers and interns (Account → Staff mode). The backend refuses
administrators; they use the web panel. Each action shows only when the role
allows it, and the backend checks again.

| Tab | What it does |
| --- | --- |
| Orders | Filters (also "Mine" and "Awaiting approval"), approve, assign to me, mark as paid, parcels with tracking, partial and full refunds |
| Scan | Finds products and orders by barcode, SKU or order number |
| Tasks | Orders to approve, refund requests, returns, support inbox, receiving deliveries, stock counts |
| Alerts, Profile | Notifications and settings |

Staff with two-factor sign-in type a code from their authenticator app or a
backup code. Orders wait for approval only when the backend's
`orderApprovalThreshold` setting is above 0. Stock counts save by themselves a
moment after each change. The camera scanner is not available on web; type the
code there.

## API contract

The backend is the source: `docs/mobile-integration.md` (shop),
`docs/integration.md` (staff) and `docs/openapi.json` in `ecommerce-backend`.
The app's side is in `lib/api/store.ts`, `lib/api/staff.ts` and `lib/api/types.ts`.

## License

[MIT](LICENSE)
