import type { Metadata } from "next";
import { Geist, Geist_Mono, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { AppProviders } from "@/components/app-providers";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Stärke · High-Performance Strength & Gym Tracker",
    template: "%s | Stärke",
  },
  description:
    "Stärke (German for 'Strength') is an all-in-one, local-first strength training companion, gym gate QR attendance system, routine split builder, and nutrition tracker designed for dedicated athletes.",
  applicationName: "Stärke",
  icons: {
    icon: "/assets/starke_logo.png",
    shortcut: "/assets/starke_logo.png",
    apple: "/assets/starke_logo.png",
  },
  keywords: [
    "Stärke",
    "Starke",
    "strength training",
    "workout tracker",
    "gym check-in",
    "gym gate QR scanner",
    "fitness planner",
    "progressive overload",
    "routine splits",
    "exercise library",
    "calorie tracker",
    "macro tracker",
    "body composition",
    "local-first fitness",
  ],
  authors: [{ name: "Stärke" }],
  creator: "Stärke",
  openGraph: {
    title: "Stärke · High-Performance Strength & Gym Tracker",
    description:
      "Stärke (German for 'Strength') is an all-in-one, local-first strength training companion, gym gate QR attendance system, and nutrition tracker.",
    type: "website",
    locale: "en_US",
    siteName: "Stärke",
    images: [
      {
        url: "/assets/starke_logo.png",
        width: 512,
        height: 512,
        alt: "Stärke Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Stärke · High-Performance Strength & Gym Tracker",
    description:
      "Stärke (German for 'Strength') is an all-in-one, local-first strength training companion, gym gate QR attendance system, and nutrition tracker.",
    images: ["/assets/starke_logo.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "dark",
        "h-full",
        "antialiased",
        geistSans.variable,
        geistMono.variable,
        "font-mono",
        jetbrainsMono.variable,
      )}
    >
      <body className="min-h-full flex flex-col overflow-x-hidden">
        <AppProviders>
          <DashboardLayout>{children}</DashboardLayout>
        </AppProviders>
      </body>
    </html>
  );
}
