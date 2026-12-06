import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mruczuś Transport — Oława",
  description: "Tablica odjazdów, rozkłady jazdy i mapa komunikacji w Oławie.",
  applicationName: "Mruczuś Transport"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pl">
      <body>{children}</body>
    </html>
  );
}
