# Ecommerce customer app

Expo (SDK 58) shopping app for customers. It talks to the `/store/*` API of
[`ecommerce-backend`](../ecommerce-backend) (see its `docs/mobile-integration.md`).

## Run it

1. Start the backend (`pnpm start:dev` in `ecommerce-backend`, port 4000 by default).
2. Install and start the app:

   ```bash
   npm install
   npx expo start
   ```

Test accounts (seeded by the backend, password `password123`):

- Customer: `customer@ag-market.com`
- Staff mode: `manager@ag-market.com`, `worker@ag-market.com`, `intern@ag-market.com`

## Pointing the app at the API

By default the app calls port 4000 on the machine that runs Metro, so a phone
on the same Wi-Fi reaches your computer, and web uses `http://localhost:4000`.
To use another server, create `.env.local`:

```env
EXPO_PUBLIC_API_URL=https://api.ag-market.com
```

Restart `npx expo start` after changing it. For Expo web, add the web origin
(for example `http://localhost:8081`) to the backend's `CORS_ORIGIN`.

## What's where

| Path | Contents |
| --- | --- |
| `app/` | Screens (Expo Router). Tabs: Home, Shop, Wishlist, Cart, Account. |
| `lib/api/` | Typed API client (`client.ts`: auth headers, single-flight token refresh, errors) and every store endpoint (`store.ts`). |
| `providers/` | `AuthProvider` (session in SecureStore, sign-in/out, guest-cart merge, push registration) and `CartProvider` (one cart API for guests and signed-in customers). |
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
  in the in-app browser. Seeded orders have no invoice, so the row is hidden
  for them; place an order to see it.
- **Payments:** orders are created with payment `pending`. The backend has no
  payment provider yet.
