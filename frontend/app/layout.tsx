import type { Metadata, Viewport } from "next";
import { RegisterSW } from "@/components/pwa/RegisterSW";
import { AuthProvider } from "@/lib/auth/AuthContext";
import "./globals.css";

// The manifest <link> is added automatically from app/manifest.ts.
export const metadata: Metadata = {
  title: "Sport po dzwonku",
  description: "Znajdź i zarezerwuj szkolne obiekty sportowe dostępne po lekcjach w Lublinie.",
  applicationName: "Sport po dzwonku",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Sport po dzwonku",
  },
};

export const viewport: Viewport = {
  themeColor: "#f5f5ef",
  width: "device-width",
  initialScale: 1,
  // Lets env(safe-area-inset-*) work (bottom nav on iPhones in standalone mode).
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pl">
      <body className="bg-paper text-ink antialiased">
        <AuthProvider>{children}</AuthProvider>
        <RegisterSW />
      </body>
    </html>
  );
}
