import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.ekopdesignz.orpath",
  appName: "OrPath",
  webDir: "mobile-shell",
  server: {
    // Temporary hosted-origin bridge while Next.js server features remain dynamic.
    url: "https://or-path.vercel.app",
    cleartext: false,
    allowNavigation: ["or-path.vercel.app", "*.supabase.co"],
  },
  plugins: {
    StatusBar: {
      backgroundColor: "#103c2e",
      style: "LIGHT",
      overlaysWebView: false,
    },
    SplashScreen: {
      launchShowDuration: 1800,
      backgroundColor: "#103c2e",
      showSpinner: false,
    },
    Keyboard: {
      resize: "native",
      style: "DARK",
      resizeOnFullScreen: true,
    },
  },
  ios: { contentInset: "automatic" },
  android: { allowMixedContent: false },
};

export default config;
