import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { SIDEBAR_INIT_SCRIPT } from "@/components/layout/sidebar-state";

import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "NOCTRA", template: "%s | NOCTRA" },
  description: "Record your sleep and personal goals, and see how consistent you are across the year.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#080d18",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script below sets data-sidebar before React hydrates this element.
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} antialiased`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: SIDEBAR_INIT_SCRIPT }} />
        {children}
      </body>
    </html>
  );
}
