import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/lib/cart";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "gharkala — Verified Homemade Products from Surat",
  description:
    "Curated marketplace for homemade non-food products, made by home-based makers in Surat. Every seller and product is verified.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-stone-50 text-stone-900 antialiased">
        <CartProvider>
          <Header />
          <main>{children}</main>
          <footer className="mt-16 border-t border-stone-200 bg-white py-8 text-center text-sm text-stone-500">
            <p>gharkala — homemade with love in Surat 🧡</p>
            <p className="mt-2 space-x-4">
              <a href="/terms" className="underline">Terms of Service</a>
              <a href="/privacy" className="underline">Privacy Policy</a>
            </p>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
