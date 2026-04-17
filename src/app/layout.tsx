import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { NotificationProvider } from "@/context/NotificationContext";
import AppFooter from "@/components/AppFooter";
import { readAppConfig } from "@/lib/app-config";


const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
    title: "Campus Marketplace",
    description: "Премиальная платформа объявлений и переписок для кампуса",
};

export default function RootLayout({
                                       children,
                                   }: Readonly<{
    children: React.ReactNode;
}>) {
    const appConfig = readAppConfig();

    return (
        <html lang="ru">
        <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <NotificationProvider>
            {children}
            <AppFooter adminId={appConfig.admin_id} supportAdId={appConfig.support_ad_id} />
        </NotificationProvider>
        </body>
        </html>
    );
}
