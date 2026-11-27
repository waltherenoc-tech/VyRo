import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";
import { ToastProvider } from "@/components/ui/Toast";
import { LibraryProvider } from "@/lib/store/library";
import { SessionProvider } from "@/lib/store/session";

export const metadata: Metadata = {
  title: { default: "VYRO — Watch. Create. Discover.", template: "%s · VYRO" },
  description: "VYRO is a video platform where creators and viewers connect, discover content and grow together.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${GeistSans.variable} antialiased`}>
      <body>
        <SessionProvider>
          <LibraryProvider>
            <ToastProvider>
              <AppShell>{children}</AppShell>
            </ToastProvider>
          </LibraryProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
