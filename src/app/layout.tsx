import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Therapy Learning Companion (TLC)",
  description: "An application-focused learning companion for therapy students before and during CPE.",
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
