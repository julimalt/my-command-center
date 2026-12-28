import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "My Command Center",
  description: "Your personal and business operating space"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
