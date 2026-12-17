import type { Metadata, Viewport } from "next";
import "@fontsource/bebas-neue/latin-400.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import type { ReactNode } from "react";
import AppShell from "@/components/AppShell";
import { ToastProvider } from "@/components/ui/Toast";
import { SHARE_TEXT, SHARE_URL } from "@/lib/share";
import "./globals.css";

export const metadata: Metadata = {
  // Absolute URLs for the share preview image (opengraph-image.tsx).
  metadataBase: new URL(SHARE_URL),
  title: { default: "Mission Fragrances", template: "%s · Mission Fragrances" },
  description: "Honor. Courage. Commitment. Put them into action.",
  manifest: "/manifest.webmanifest",
  applicationName: "Mission Fragrances",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Mission Fragrances",
  },
  openGraph: {
    type: "website",
    siteName: "Mission Fragrances",
    title: "Mission Fragrances: Turn Scent Into Action",
    description: SHARE_TEXT.short,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Mission Fragrances: Turn Scent Into Action",
    description: SHARE_TEXT.short,
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#07090D",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <ToastProvider>
          <AppShell>{children}</AppShell>
        </ToastProvider>
      </body>
    </html>
  );
}
