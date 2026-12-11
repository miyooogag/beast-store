import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: "BEAST STORE",
  description: "Premium bergaransi. Proses kilat, amanah, no ribet. Buka 08.00–23.00 WIB.",
  openGraph: {
    title: "BEAST STORE",
    description: "Premium bergaransi. Proses kilat, amanah, no ribet.",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "BEAST STORE" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "BEAST STORE",
    description: "Premium bergaransi. Proses kilat, amanah, no ribet.",
    images: ["/og.png"],
  },
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
