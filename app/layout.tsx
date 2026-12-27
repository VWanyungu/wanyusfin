import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import { LiveNotifications } from "@/components/live-notifications";
import { Toaster } from "@/components/toast";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Wanyus FinApp",
  description: "Give every shilling a job.",
  appleWebApp: { capable: true, title: "Wanyus", statusBarStyle: "black" },
};

export const viewport: Viewport = { themeColor: "#000000", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Applies the saved theme before first paint; the side menu's switch writes it. */}
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem("menu-theme")==="light")document.documentElement.dataset.theme="light"}catch{}` }} />
      </head>
      <body className="min-h-full bg-bg font-sans text-fg">
        {children}
        <Toaster />
        <Suspense>
          <LiveNotifications />
        </Suspense>
      </body>
    </html>
  );
}
