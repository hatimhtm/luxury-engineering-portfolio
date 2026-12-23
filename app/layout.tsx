import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./world.css";
import "./work.css";
import "./case.css";
import ThemeProvider from "@/components/ui/ThemeProvider";
import SiteNav from "@/components/site/SiteNav";
import SiteFooter from "@/components/site/SiteFooter";
import PageTurn from "@/components/motion/PageTurn";
import { themeScript } from "@/lib/theme-script";
import { motionScript, motionStyles } from "@/lib/motion-script";
import { og } from "@/lib/meta";
import { SITE_URL } from "@/lib/site";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/react";

/* Satoshi (Indian Type Foundry, Fontshare, ITF Free Font License), self-hosted. */
const satoshi = localFont({
    src: [
        { path: "./fonts/Satoshi-Variable.woff2", weight: "300 900", style: "normal" },
        { path: "./fonts/Satoshi-VariableItalic.woff2", weight: "300 900", style: "italic" },
    ],
    variable: "--font-satoshi",
    display: "swap",
});

/* Clash Display (Indian Type Foundry, Fontshare, ITF Free Font License), for big headings. */
const clash = localFont({
    src: [{ path: "./fonts/ClashDisplay-Variable.woff2", weight: "200 700", style: "normal" }],
    variable: "--font-clash",
    display: "swap",
});

const TITLE = "Hatim El Hassak, product engineer";
const DESCRIPTION =
    "Native apps for iPhone, Mac and Android, and the systems behind them. GoPilates, Hope Assistant, Viral OS, Estelle and more, written up as case studies.";

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: { default: TITLE, template: "%s, Hatim El Hassak" },
    description: DESCRIPTION,
    keywords: ["iOS developer", "SwiftUI", "Kotlin", "Next.js", "product engineer", "freelance", "Hatim El Hassak"],
    authors: [{ name: "Hatim El Hassak", url: SITE_URL }],
    creator: "Hatim El Hassak",
    icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }, { url: "/favicon-32.png", sizes: "32x32", type: "image/png" }] },
    openGraph: { type: "website", url: SITE_URL, siteName: "Hatim El Hassak", title: TITLE, description: DESCRIPTION, images: [{ ...og("home"), alt: TITLE }] },
    twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [og("home").url] },
    robots: { index: true, follow: true },
};

// The site opens in light mode on every device; the toggle repaints this for dark.
export const viewport: Viewport = {
    themeColor: "#F6F5F1",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="en" className={`${satoshi.variable} ${clash.variable}`} suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{ __html: themeScript }} />
                <script dangerouslySetInnerHTML={{ __html: motionScript }} />
            </head>
            <body className="bg-page text-ink antialiased">
                <script dangerouslySetInnerHTML={{ __html: motionStyles }} />
                <ThemeProvider>
                    <SiteNav />
                    <main>{children}</main>
                    <SiteFooter />
                </ThemeProvider>
                <PageTurn />
                <SpeedInsights />
                <Analytics />
            </body>
        </html>
    );
}
