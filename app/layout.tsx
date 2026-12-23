import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OrPath — Let the Word Lead | Bible & API Ecosystem",
  description: "OrPath is a free Bible app and a partner API platform for Bible apps, devotionals, churches, worship presentation and gospel broadcasting software.",
  applicationName: "OrPath",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "OrPath" },
};

export const viewport: Viewport = {
  themeColor: "#103c2e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
