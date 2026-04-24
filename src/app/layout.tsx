import type { Metadata } from "next";
import "./globals.css";
import { NotificationProvider } from "@/context/NotificationContext";
import AppFooter from "@/components/AppFooter";
import { readAppConfig } from "@/lib/app-config";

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
    const publicConfigScript = JSON.stringify({
        api_base_url: appConfig.api_base_url,
        media_base_url: appConfig.media_base_url,
    }).replace(/</g, '\\u003c');

    return (
        <html lang="ru">
        <head>
            <script
                dangerouslySetInnerHTML={{
                    __html: `window.__APP_CONFIG__ = ${publicConfigScript};`,
                }}
            />
        </head>
        <body>
        <NotificationProvider>
            {children}
            <AppFooter adminId={appConfig.admin_id} supportAdId={appConfig.support_ad_id} />
        </NotificationProvider>
        </body>
        </html>
    );
}
