"use client";
import { SessionProvider } from "./Session";
import { CartProvider } from "./Cart";
import { Header } from "./Header";
import { Footer } from "./Footer";
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <CartProvider>
        <Header />
        {children}
        <Footer />
      </CartProvider>
    </SessionProvider>
  );
}
