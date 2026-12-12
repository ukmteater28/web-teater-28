import type { MetadataRoute } from "next";
import { PROGRAMS } from "@/data/organization";
import { getProductions, getPublishedEvents } from "@/lib/queries/public";
import { getSiteOrigin } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = getSiteOrigin();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${origin}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${origin}/tentang`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${origin}/program`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${origin}/karya`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${origin}/prestasi`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${origin}/galeri`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${origin}/bank-naskah`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${origin}/tiket`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${origin}/cek-tiket`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];

  const programRoutes: MetadataRoute.Sitemap = PROGRAMS.map((program) => ({
    url: `${origin}/program/${program.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  let productionRoutes: MetadataRoute.Sitemap = [];
  let eventRoutes: MetadataRoute.Sitemap = [];

  try {
    const [productions, publishedEvents] = await Promise.all([
      getProductions({ limit: 100 }),
      getPublishedEvents(),
    ]);

    productionRoutes = productions.map((prod) => ({
      url: `${origin}/karya/${prod.slug}`,
      lastModified: prod.created_at ? new Date(prod.created_at) : now,
      changeFrequency: "monthly",
      priority: 0.7,
    }));

    eventRoutes = publishedEvents.map((ev) => ({
      url: `${origin}/event/${ev.slug}`,
      lastModified: ev.created_at ? new Date(ev.created_at) : now,
      changeFrequency: "daily",
      priority: 0.9,
    }));
  } catch {
    productionRoutes = [];
    eventRoutes = [];
  }

  return [...staticRoutes, ...eventRoutes, ...programRoutes, ...productionRoutes];
}
