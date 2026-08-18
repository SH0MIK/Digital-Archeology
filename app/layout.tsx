import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Digital Archaeology — dig through a repo's git history",
  description:
    "Point it at a GitHub repo and see its commit history as sediment: dead files fossilize, ghost branches go extinct.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
