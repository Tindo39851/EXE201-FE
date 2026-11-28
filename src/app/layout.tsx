import type { Metadata } from "next";
import Script from "next/script";
import { Exo_2, Be_Vietnam_Pro, Share_Tech_Mono } from "next/font/google";
import "./globals.css";
import "@livekit/components-styles";

const exo2 = Exo_2({
  subsets: ["latin", "vietnamese"],
  variable: "--font-orbitron",
  weight: ["400", "500", "600", "700", "800"],
});

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  variable: "--font-rajdhani",
  weight: ["300", "400", "500", "600", "700"],
});

const shareTechMono = Share_Tech_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: "400",
});

export const metadata: Metadata = {
  title: "GameTrust — Find Your Squad",
  description: "The Premier Competitive Player Matching Platform",
};

import { AuthProvider } from "@/contexts/AuthContext";
import { AppStateProvider } from "@/contexts/AppStateContext";
import { VoiceSessionProvider } from "@/contexts/VoiceSessionContext";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" data-scroll-behavior="smooth">
      <body
        className={`${exo2.variable} ${beVietnamPro.variable} ${shareTechMono.variable} bg-gt-bg text-gt-text font-rajdhani antialiased`}
      >
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-Z20J36G2SD" strategy="afterInteractive" />
        <Script id="ga4-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){window.dataLayer.push(arguments);}
            gtag("js", new Date());
            gtag("config", "G-Z20J36G2SD");
          `}
        </Script>
        <AuthProvider>
          <AppStateProvider>
            <VoiceSessionProvider>{children}</VoiceSessionProvider>
          </AppStateProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
