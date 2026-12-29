import type { Metadata } from "next";
import "./globals.css";
import { GlobalShopDock } from "@/components/GlobalShopDock";

export const metadata: Metadata = {
  title: "EaziLoyalty — Digital Stamp Cards, Tear-Off Receipts & Shop QR Hub",
  description: "EaziBusiness Ecosystem • Digital Loyalty, Wi-Fi QR Hub & Retention CRM",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#E3EBF0] text-[#0B5374] antialiased selection:bg-[#99DBE5] selection:text-[#0B5374]">
        {children}
        <GlobalShopDock />
      </body>
    </html>
  );
}
