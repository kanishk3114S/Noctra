import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Lexend } from "next/font/google";

import { SIDEBAR_INIT_SCRIPT } from "@/components/layout/sidebar-state";

import "./globals.css";

const lexend = Lexend({ variable: "--font-lexend", subsets: ["latin"] });
const hanken = Hanken_Grotesk({ variable: "--font-hanken", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "NOCTRA", template: "%s | NOCTRA" },
  description: "Record your sleep and personal goals, and see how consistent you are across the year.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#0c1119",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script below sets data-sidebar before React hydrates this element.
    <html lang="en" className={`${lexend.variable} ${hanken.variable} antialiased`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: SIDEBAR_INIT_SCRIPT }} />
        {children}
      </body>
    </html>
  );
}
