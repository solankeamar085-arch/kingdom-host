
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KINGDOM HOST | Your Projects. Your Cloud.",
  description:
    "KINGDOM HOST is a free bot hosting platform project for Discord bots, Telegram bots, applications and scripts.",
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
