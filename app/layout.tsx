import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Playfair_Display, DM_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultLocale } from "@/lib/i18n/config";
import "./globals.css";

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "roteero — Plan trips, share with friends",
  description: "Create beautiful trip itineraries and share them with your travel group.",
  authors: [{ name: "roteero" }],
  openGraph: {
    title: "roteero — Plan trips, share with friends",
    description: "Create beautiful trip itineraries and share them with your travel group.",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const lang = cookieStore.get("locale")?.value || defaultLocale;

  return (
    <html lang={lang} className={`${playfairDisplay.variable} ${dmSans.variable}`}>
      <body className="bg-background text-foreground font-body">
        <TooltipProvider>
          <Toaster />
          <Sonner />
          {children}
        </TooltipProvider>
      </body>
    </html>
  );
}
