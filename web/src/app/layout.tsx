import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { BackendWarmup } from "@/components/BackendWarmup";
import "./globals.css";

export const metadata: Metadata = {
  title: "FounderAI",
  description: "AI-enabled founder and investor platform",
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <BackendWarmup />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
