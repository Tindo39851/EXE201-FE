import type { Metadata } from "next";
import Script from "next/script";
import { Space_Grotesk, Nunito, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import "@livekit/components-styles";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin", "vietnamese"],
  variable: "--font-space-grotesk",
});

const nunito = Nunito({
  subsets: ["latin", "vietnamese"],
  variable: "--font-nunito",
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  variable: "--font-jetbrains-mono",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "GameTrust — Find Your Squad",
  description: "The Premier Competitive Player Matching Platform",
};

import { AuthProvider } from "@/contexts/AuthContext";
import { AppStateProvider } from "@/contexts/AppStateContext";
import { VoiceSessionProvider } from "@/contexts/VoiceSessionContext";
import { PreferencesProvider } from "@/contexts/PreferencesContext";
import { AuthGate } from "@/components/auth/AuthGate";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${spaceGrotesk.variable} ${nunito.variable} ${jetbrainsMono.variable}`}
      data-scroll-behavior="smooth"
    >
      <body
        className={`${spaceGrotesk.variable} ${nunito.variable} ${jetbrainsMono.variable} bg-gt-bg text-gt-text font-sans antialiased`}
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
        <PreferencesProvider>
          <AuthProvider>
            <AppStateProvider>
              <VoiceSessionProvider>
                <AuthGate>{children}</AuthGate>
              </VoiceSessionProvider>
            </AppStateProvider>
          </AuthProvider>
        </PreferencesProvider>
      </body>
    </html>
  );
}
