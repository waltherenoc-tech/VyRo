import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";
import { ToastProvider } from "@/components/ui/Toast";
import { YtFollowSync } from "@/components/youtube/YtFollowSync";
import { I18nProvider } from "@/lib/i18n-provider";
import { LibraryProvider } from "@/lib/store/library";
import { SessionProvider } from "@/lib/store/session";

export const metadata: Metadata = {
  title: { default: "VYRO — Watch. Create. Discover.", template: "%s · VYRO" },
  description: "VYRO is a video platform where creators and viewers connect, discover content and grow together.",
  applicationName: "VYRO",
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon-192.png", sizes: "192x192" }], apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "VYRO", statusBarStyle: "black" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
  viewportFit: "cover",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${GeistSans.variable} antialiased`}>
      <body>
        <I18nProvider>
        <SessionProvider>
          <LibraryProvider>
            <ToastProvider>
              <YtFollowSync />
              <AppShell>{children}</AppShell>
            </ToastProvider>
          </LibraryProvider>
        </SessionProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
