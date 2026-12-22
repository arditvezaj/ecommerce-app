import type { SocialProvider } from "@/lib/api/types";
import type { SocialResult } from "./social";

/** Google and Apple sign-in use the native apps' SDKs; the web version has email and password only. */
export const supportedProviders = (): SocialProvider[] => [];

export const signInWithProvider = async (): Promise<SocialResult | null> => null;
