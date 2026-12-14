import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Study Duel", description: "Study your own material. Challenge a friend." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fa" dir="rtl"><body>{children}</body></html>;
}