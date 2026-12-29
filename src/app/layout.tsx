import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { InstallPromptInitScript } from "@/components/pwa/install-prompt-init-script";
import { OfflineBanner } from "@/components/pwa/offline-banner";
import { PwaManager } from "@/components/pwa/pwa-manager";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeInitScript } from "@/components/theme-script";
import { Toaster } from "@/components/ui/sonner";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "LockIn — Set goals. Build routines. Stay accountable.",
    template: "%s · LockIn",
  },
  description:
    "LockIn connects your longer-term goals to milestones, daily tasks, and repeatable habits so you always know what to do next.",
  applicationName: "LockIn",
  appleWebApp: {
    capable: true,
    title: "LockIn",
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6F3FC" },
    { media: "(prefers-color-scheme: dark)", color: "#1E1733" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <ThemeInitScript />
        <InstallPromptInitScript />
      </head>
      <body className="ambient-page flex min-h-full flex-col">
        <ThemeProvider>
          <PwaManager />
          <OfflineBanner />
          {children}
          <Toaster position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}