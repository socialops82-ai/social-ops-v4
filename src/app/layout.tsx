import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SOCIAL OPS v4 - Niche-Isolated Multi-Account Monetization System",
  description: "A comprehensive multi-agent system for researching profitable niches, creating niche-pure content, managing compliance, and projecting revenue for social media monetization.",
  keywords: ["Social Media", "Monetization", "Niche Research", "Content Strategy", "Revenue Projection", "Multi-Agent", "YouTube", "TikTok", "Instagram"],
  authors: [{ name: "SOCIAL OPS Team" }],
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "SOCIAL OPS v4",
    description: "Niche-Isolated Multi-Account Monetization System",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SOCIAL OPS v4",
    description: "Niche-Isolated Multi-Account Monetization System",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
