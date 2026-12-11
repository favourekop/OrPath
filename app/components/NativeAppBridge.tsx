"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { StatusBar, Style } from "@capacitor/status-bar";
import { SplashScreen } from "@capacitor/splash-screen";

export default function NativeAppBridge() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let active = true;
    const listeners: Array<{ remove: () => Promise<void> }> = [];

    void (async () => {
      try {
        await StatusBar.setBackgroundColor({ color: "#103c2e" });
        await StatusBar.setStyle({ style: Style.Light });
        await SplashScreen.hide();
      } catch (error) {
        console.warn("OrPath native system UI setup:", error);
      }

      try {
        const back = await App.addListener("backButton", ({ canGoBack }) => {
          if (!active) return;
          if (canGoBack && window.history.length > 1) router.back();
          else if (pathname !== "/") router.push("/");
        });
        listeners.push(back);
      } catch (error) {
        console.warn("OrPath native back navigation setup:", error);
      }
    })();

    return () => {
      active = false;
      for (const listener of listeners) void listener.remove();
    };
  }, [pathname, router]);

  return null;
}
