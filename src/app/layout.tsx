import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OT Learning Companion",
  description: "A guided learning companion for OT students before and during CPE.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
