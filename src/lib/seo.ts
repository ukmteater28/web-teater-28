import type { Metadata } from "next";
import { ORGANIZATION_IDENTITY } from "@/data/organization";
import type { EventWithSessions } from "@/lib/queries/public";
import { parseProductionCredits } from "@/lib/utils/production-credits";
import type { Production } from "@/types/database";

export const SITE_BRAND_NAME = "Teater 28";
export const SITE_FULL_NAME = ORGANIZATION_IDENTITY.name;
export const DEFAULT_OG_IMAGE = "/images/tentang-beranda.jpg";

/**
 * Mengembalikan origin kanonis situs tanpa trailing slash.
 */
export function getSiteOrigin(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

/**
 * Mengembalikan objek URL aman untuk `metadataBase` Next.js.
 */
export function getMetadataBaseUrl(): URL {
  try {
    return new URL(getSiteOrigin());
  } catch {
    return new URL("http://localhost:3000");
  }
}

export function resolveAbsoluteUrl(origin: string, pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const normalizedPath = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${origin}${normalizedPath}`;
}

export interface PublicMetadataOptions {
  title: string;
  description: string;
  path: string;
  image?: string | null;
  imageAlt?: string;
  absoluteTitle?: boolean;
  openGraphTitle?: string;
}

/**
 * Membangun objek Metadata konsisten dengan canonical URL, Open Graph, dan Twitter Card.
 */
export function buildPublicMetadata({
  title,
  description,
  path,
  image,
  imageAlt,
  absoluteTitle = false,
  openGraphTitle,
}: PublicMetadataOptions): Metadata {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const ogImage = image?.trim() || DEFAULT_OG_IMAGE;
  const resolvedOgTitle =
    openGraphTitle ?? (absoluteTitle ? title : `${title} · ${SITE_FULL_NAME}`);
  const resolvedAlt = imageAlt || resolvedOgTitle;

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: normalizedPath,
    },
    openGraph: {
      type: "website",
      locale: "id_ID",
      siteName: `${SITE_BRAND_NAME} · ${SITE_FULL_NAME}`,
      url: normalizedPath,
      title: resolvedOgTitle,
      description,
      images: [
        {
          url: ogImage,
          alt: resolvedAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: resolvedOgTitle,
      description,
      images: [ogImage],
    },
  };
}

/**
 * Serialisasi JSON-LD aman dari injeksi script tag.
 */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/**
 * Grafik terstruktur global untuk PerformingGroup (UKM Teater 28) + WebSite.
 * Semua atribut sesuai fakta publik organisasi.
 */
export function buildRootSeoGraph(origin: string): Record<string, unknown> {
  const organizationId = `${origin}/#organization`;
  const websiteId = `${origin}/#website`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["PerformingGroup", "Organization"],
        "@id": organizationId,
        name: SITE_FULL_NAME,
        alternateName: [
          "Teater 28",
          "UKM Teater 28",
          "Teater 28 Unsil",
          "Teater 28 Universitas Siliwangi",
        ],
        url: origin,
        logo: {
          "@type": "ImageObject",
          url: resolveAbsoluteUrl(origin, ORGANIZATION_IDENTITY.logoPath),
        },
        image: resolveAbsoluteUrl(origin, DEFAULT_OG_IMAGE),
        description:
          "Unit Kegiatan Mahasiswa (UKM) Teater 28 Universitas Siliwangi, wadah seni pertunjukan, teater, sastra, dan musik panggung yang berdiri sejak 28 Oktober 1990 di Tasikmalaya.",
        foundingDate: "1990-10-28",
        slogan: ORGANIZATION_IDENTITY.slogan,
        email: ORGANIZATION_IDENTITY.email,
        telephone: "+6287775240918",
        address: {
          "@type": "PostalAddress",
          streetAddress:
            "Gd. Mandala Lantai 2, Pusat Kegiatan Mahasiswa Universitas Siliwangi, Jl. Siliwangi No. 24",
          addressLocality: "Tasikmalaya",
          addressRegion: "Jawa Barat",
          postalCode: "46115",
          addressCountry: "ID",
        },
        parentOrganization: {
          "@type": "CollegeOrUniversity",
          name: "Universitas Siliwangi",
        },
        sameAs: [
          ORGANIZATION_IDENTITY.socialLinks.instagram,
          ORGANIZATION_IDENTITY.socialLinks.youtube,
          ORGANIZATION_IDENTITY.socialLinks.tiktok,
        ],
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: SITE_BRAND_NAME,
        alternateName: [
          "UKM Teater 28",
          "UKM Teater 28 Universitas Siliwangi",
          "Teater 28 Unsil",
        ],
        url: origin,
        inLanguage: "id-ID",
        publisher: {
          "@id": organizationId,
        },
      },
    ],
  };
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function buildBreadcrumbJsonLd(
  origin: string,
  items: BreadcrumbItem[]
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.path === "/" ? origin : resolveAbsoluteUrl(origin, item.path),
    })),
  };
}

export function buildProductionJsonLd(
  origin: string,
  production: Production,
  programTitle: string
): Record<string, unknown> {
  const image =
    production.poster_url ||
    production.documentation_images[0] ||
    DEFAULT_OG_IMAGE;
  const credits = parseProductionCredits(production.credits);

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: production.title,
    description:
      production.synopsis?.trim() ||
      `Arsip dokumentasi pementasan ${production.title} (${production.year}), program ${programTitle} ${SITE_FULL_NAME}.`,
    url: `${origin}/karya/${production.slug}`,
    image: resolveAbsoluteUrl(origin, image),
    datePublished: String(production.year),
    genre: programTitle,
    inLanguage: "id-ID",
    creator: {
      "@id": `${origin}/#organization`,
    },
  };

  if (credits.sutradara) {
    schema.director = {
      "@type": "Person",
      name: credits.sutradara,
    };
  }

  if (credits.penulis_naskah) {
    schema.author = {
      "@type": "Person",
      name: credits.penulis_naskah,
    };
  }

  return schema;
}

export function buildTheaterEventJsonLd(
  origin: string,
  event: EventWithSessions
): Record<string, unknown> {
  const image = event.poster_url || DEFAULT_OG_IMAGE;
  const openPrices = event.sessions
    .flatMap((session) => session.tiers.filter((tier) => tier.is_open))
    .map((tier) => tier.price);
  const startDate =
    event.next_session_datetime || event.sessions[0]?.session_datetime || undefined;

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "TheaterEvent",
    name: event.title,
    description:
      event.synopsis?.trim() ||
      `Pementasan ${event.title} oleh ${SITE_FULL_NAME}.`,
    url: `${origin}/event/${event.slug}`,
    image: resolveAbsoluteUrl(origin, image),
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus:
      event.status === "published"
        ? "https://schema.org/EventScheduled"
        : "https://schema.org/EventPostponed",
    location: {
      "@type": "Place",
      name: event.venue || "Universitas Siliwangi",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Tasikmalaya",
        addressRegion: "Jawa Barat",
        addressCountry: "ID",
      },
    },
    organizer: {
      "@id": `${origin}/#organization`,
    },
  };

  if (startDate) {
    schema.startDate = startDate;
  }

  if (event.director?.trim()) {
    schema.director = {
      "@type": "Person",
      name: event.director.trim(),
    };
  }

  if (openPrices.length > 0 && event.status === "published") {
    const lowPrice = Math.min(...openPrices);
    const highPrice = Math.max(...openPrices);
    schema.offers = {
      "@type": "AggregateOffer",
      url: `${origin}/event/${event.slug}`,
      priceCurrency: "IDR",
      lowPrice,
      highPrice,
      availability:
        event.total_remaining_quota > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/SoldOut",
    };
  }

  return schema;
}
