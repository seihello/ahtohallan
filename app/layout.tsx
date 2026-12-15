import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import ServiceWorkerRegistrar from "@/components/service-worker-registrar";
import { SiteNavSidebar } from "@/components/site-nav";
import SiteBackdrop from "@/components/site-backdrop";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/geist-sans.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
});

const geistMono = localFont({
  src: "./fonts/geist-mono.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
});

const cinzel = localFont({
  src: "./fonts/cinzel.woff2",
  variable: "--font-cinzel",
  weight: "400 900",
  adjustFontFallback: "Times New Roman",
});

export const metadata: Metadata = {
  title: "Ahtohallan",
  description: "Learn English Vocab",
};

export const viewport: Viewport = {
  themeColor: "#150E22",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icon192.png" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${cinzel.variable} antialiased sm:min-h-screen`}
      >
        <SiteBackdrop />
        <ServiceWorkerRegistrar />
        <SiteNavSidebar />
        <div className="sm:pl-60">{children}</div>
      </body>
    </html>
  );
}
