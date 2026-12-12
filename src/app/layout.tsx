import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import {
  buildRootSeoGraph,
  DEFAULT_OG_IMAGE,
  getMetadataBaseUrl,
  getSiteOrigin,
  SITE_BRAND_NAME,
  SITE_FULL_NAME,
} from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import "./globals.css";

const gambetta = localFont({
  src: [
    {
      path: "./fonts/Gambetta-300-700-Regular.woff2",
      weight: "300 700",
      style: "normal",
    },
    {
      path: "./fonts/Gambetta-300-700-Italic.woff2",
      weight: "300 700",
      style: "italic",
    },
  ],
  variable: "--font-gambetta",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

const satoshi = localFont({
  src: [
    {
      path: "./fonts/Satoshi-300-900-Regular.woff2",
      weight: "300 900",
      style: "normal",
    },
  ],
  variable: "--font-satoshi",
  display: "swap",
  fallback: ["system-ui", "-apple-system", "Segoe UI", "sans-serif"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0C0A09",
};

const googleVerification =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: getMetadataBaseUrl(),
  applicationName: SITE_BRAND_NAME,
  title: {
    default: "Teater 28 — UKM Teater 28 Universitas Siliwangi",
    template: "%s · UKM Teater 28",
  },
  description:
    "Website resmi Teater 28 (UKM Teater 28 Universitas Siliwangi). Arsip dokumentasi pementasan sejak 1990, Bank Naskah terbuka, program kerja, dan pemesanan tiket pertunjukan.",
  keywords: [
    "Teater 28",
    "UKM Teater 28",
    "Teater 28 Universitas Siliwangi",
    "Teater 28 Unsil",
    "Teater Tasikmalaya",
    "Bank Naskah Teater",
    "Tiket Teater Tasikmalaya",
    "Seni Pertunjukan Universitas Siliwangi",
  ],
  authors: [{ name: SITE_FULL_NAME }],
  creator: SITE_FULL_NAME,
  publisher: SITE_FULL_NAME,
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  ...(googleVerification ? { verification: { google: googleVerification } } : {}),
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: `${SITE_BRAND_NAME} · ${SITE_FULL_NAME}`,
    title: "Teater 28 — UKM Teater 28 Universitas Siliwangi",
    description:
      "Website resmi UKM Teater 28 Universitas Siliwangi. Arsip pementasan sejak 1990, Bank Naskah terbuka, dan loket tiket resmi.",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "UKM Teater 28 Universitas Siliwangi",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Teater 28 — UKM Teater 28 Universitas Siliwangi",
    description:
      "Arsip dokumentasi pementasan, Bank Naskah terbuka, dan loket tiket resmi UKM Teater 28 Universitas Siliwangi.",
    images: [DEFAULT_OG_IMAGE],
  },
};

const INTRO_GATE_SCRIPT = `
(function(){
  try {
    if (window.location.pathname.indexOf('/admin') === 0) return;
    var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!rm && !window.sessionStorage.getItem('t28_intro_played_v4')) {
      document.documentElement.dataset.introActive = '1';
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  const origin = getSiteOrigin();

  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${gambetta.variable} ${satoshi.variable} h-full antialiased`}
    >
      <head>
        <link
          rel="preconnect"
          href="https://osbmfjhddjiqyqzeyyvt.supabase.co"
          crossOrigin="anonymous"
        />
        <link rel="dns-prefetch" href="https://i.ytimg.com" />
        <script dangerouslySetInnerHTML={{ __html: INTRO_GATE_SCRIPT }} />
        <JsonLd data={buildRootSeoGraph(origin)} />
      </head>
      <body className="min-h-full bg-canvas text-text-primary font-sans flex flex-col selection:bg-accent-red selection:text-text-primary">
        {children}
      </body>
    </html>
  );
}
