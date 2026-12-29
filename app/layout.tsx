import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "./components/Toast";

export const metadata: Metadata = {
  title: "Kareer360 | Discover. Decide. Direct.",
  description:
    "Psychometric career discovery, family learning profiles, and certified 1:1 career counselling.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased selection:bg-teal-500/20 selection:text-slate-900">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
