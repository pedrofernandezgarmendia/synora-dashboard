import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Synora | AI Workforce for Insurance",
  description: "Pilot dashboard: AI agent vs. human handling of insurance claims.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
