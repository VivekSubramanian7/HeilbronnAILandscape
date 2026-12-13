import type { Metadata } from "next";
import "./globals.css";

// Only Impressum and Datenschutz are Next.js pages; the WissenKompass itself is public/finder/index.html.
export const metadata: Metadata = { title: "WissenKompass" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
