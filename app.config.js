/**
 * app.json, plus Google sign-in. Its plugin needs the iOS client id at build time, so the ids
 * come from the environment (see "Google and Apple sign-in" in the README). Without them the
 * plugin still runs, because the iOS build needs its Podfile changes; the app then hides the button.
 */
module.exports = ({ config }) => {
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  const reversed = iosClientId ? iosClientId.split(".").reverse().join(".") : "com.googleusercontent.apps.not-configured";
  return {
    ...config,
    plugins: [...(config.plugins ?? []), ["react-native-nitro-google-signin", { iosUrlScheme: reversed }]],
  };
};
