import { AdminShell } from "@/components/AdminShell";
import type { Metadata } from "next";
import "./globals.css";
import localFont from "next/font/local";
const comfortaa = localFont({
  src: [
    { path: "./fonts/comfortaa-latin-400-normal.woff2", weight: "400" },
    { path: "./fonts/comfortaa-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-comfortaa",
  display: "swap",
});
export const metadata: Metadata = {
  title: "DevSchool | Le développement, par la pratique",
  description: "Formations pour construire des projets concrets en développement web.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className={comfortaa.variable}>
        <AdminShell>{children}</AdminShell>
      </body>
    </html>
  );
}
