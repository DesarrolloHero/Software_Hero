import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import "./workspace.css";
import "@/styles/design-tokens.css";
import "@/styles/components.css";
import "@/components/auth/auth.css";

export const metadata: Metadata = {
  title: "HERO CONTROL",
  description: "Plataforma interna de infraestructura digital de Agencia Hero.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <Script id="theme-init" strategy="beforeInteractive">
          {`(() => { try { const t = localStorage.getItem('hero-control-theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch (_) {} })();`}
        </Script>
      </head>
      <body>{children}</body>
    </html>
  );
}
