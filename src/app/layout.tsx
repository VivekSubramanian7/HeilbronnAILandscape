import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";

// Montserrat matches the KI-Team HN flyer.
const sans = Montserrat({ variable: "--font-montserrat", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Lernkompass Heilbronn-Franken",
  description: "Ein Einstieg zu Lern-, Weiterbildungs- und Innovationsangeboten in der Region Heilbronn-Franken.",
};

export const viewport: Viewport = { viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-theme is set by the script below before React hydrates, hence suppressHydrationWarning.
    <html lang="de" className={`${sans.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Runs before paint so a dark-mode visitor never sees a white flash. */}
        <script dangerouslySetInnerHTML={{ __html: `try{document.documentElement.dataset.theme=localStorage.getItem("theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")}catch(e){}` }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
