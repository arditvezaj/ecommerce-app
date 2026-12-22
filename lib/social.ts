import * as AppleAuthentication from "expo-apple-authentication";
import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Crypto from "expo-crypto";
import { Platform } from "react-native";

import type { SocialProvider, SocialToken } from "@/lib/api/types";

/** A signed-in provider account: the token for the API and, from Apple's first sign-in, the name. */
export type SocialResult = SocialToken & { name?: string };

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

/** Expo Go has no Google sign-in, and Apple would issue tokens for Expo Go's own app id. */
const inExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/** Which buttons this device can offer. The server's `socialLogin` config decides on top of it. */
export function supportedProviders(server: { google: boolean; apple: boolean } | undefined): SocialProvider[] {
  if (inExpoGo || !server) return [];
  const google = server.google && Boolean(webClientId) && (Platform.OS !== "ios" || Boolean(iosClientId));
  if (Platform.OS !== "ios") return google ? ["google"] : [];
  // App Store rule: an app that offers Google sign-in must offer Apple's too.
  if (!server.apple) return [];
  return google ? ["apple", "google"] : ["apple"];
}

/** A one-time value: the provider signs its hash, and the server checks the raw value against it. */
async function makeNonce() {
  const raw = Crypto.randomUUID() + Crypto.randomUUID();
  return { raw, hashed: await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, raw) };
}

/** Always asks the person, so the token is fresh. Null when they close the provider's screen. */
export async function signInWithProvider(provider: SocialProvider): Promise<SocialResult | null> {
  const nonce = await makeNonce();
  return provider === "apple" ? withApple(nonce) : withGoogle(nonce);
}

async function withApple(nonce: { raw: string; hashed: string }): Promise<SocialResult | null> {
  try {
    const { FULL_NAME, EMAIL } = AppleAuthentication.AppleAuthenticationScope;
    const credential = await AppleAuthentication.signInAsync({ requestedScopes: [FULL_NAME, EMAIL], nonce: nonce.hashed });
    if (!credential.identityToken) throw new Error("Apple returned no identity token");
    const name = [credential.fullName?.givenName, credential.fullName?.familyName].filter(Boolean).join(" ");
    return { provider: "apple", idToken: credential.identityToken, nonce: nonce.raw, name: name || undefined };
  } catch (error) {
    if ((error as { code?: string })?.code === "ERR_REQUEST_CANCELED") return null;
    throw error;
  }
}

async function withGoogle(nonce: { raw: string; hashed: string }): Promise<SocialResult | null> {
  // Loaded only when used: its native module doesn't exist in Expo Go.
  const { GoogleOneTapSignIn, isErrorWithCode, isSuccessResponse, statusCodes } = await import("react-native-nitro-google-signin");
  GoogleOneTapSignIn.configure({ webClientId: webClientId!, iosClientId, nonce: nonce.hashed });
  try {
    await GoogleOneTapSignIn.checkPlayServices();
    const response = await GoogleOneTapSignIn.presentExplicitSignIn();
    if (!isSuccessResponse(response)) return null;
    return { provider: "google", idToken: response.data.idToken, nonce: nonce.raw, name: response.data.user.name ?? undefined };
  } catch (error) {
    if (isErrorWithCode(error) && error.code === statusCodes.SIGN_IN_CANCELLED) return null;
    throw error;
  }
}
