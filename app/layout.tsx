import type { Metadata } from "next";
import { Inter } from "next/font/google";
// import "./globals.css";
import "@/app/globals.css";
import Navbar from "./components/Navbar";

// Using a clean, modern font
const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "GatePass Pro",
  description: "Secure University Gate Pass Management System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Navbar />
        {/* Main content wrapper with top margin so it doesn't hug the navbar */}
        <main className="min-h-screen pt-8 pb-16 px-4 sm:px-6">
          {children}
        </main>
      </body>
    </html>
  );
}