import type { Metadata, Viewport } from "next";
import { Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { Footer, Header } from "@/components/Header";
import { AppProviders } from "@/components/providers";
import "./globals.css";

const display = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-space-grotesk" });

export const metadata: Metadata = {
  title: "Vetra Invest — Sua visão do mercado. Sua carteira.",
  description: "Visualize o mercado de criptoativos e simule uma carteira com dinheiro fictício de acordo com o seu perfil.",
};

export const viewport: Viewport = { themeColor: "#08121f", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={display.variable}>
      <body className="min-h-screen antialiased">
        <AppProviders>
          <Header />
          <main id="conteudo">{children}</main>
          <Footer />
        </AppProviders>
      </body>
    </html>
  );
}
