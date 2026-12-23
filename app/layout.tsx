import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OrPath — Let the Word Lead | Bible & API Ecosystem",
  description: "Explore OrPath Bible and OrPath API — a connected Scripture ecosystem for readers, publishers, ministries and developers.",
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
