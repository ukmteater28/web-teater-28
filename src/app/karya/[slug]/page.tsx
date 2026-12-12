import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  buildBreadcrumbJsonLd,
  buildProductionJsonLd,
  buildPublicMetadata,
  getSiteOrigin,
} from "@/lib/seo";
import { getProgramByCategory, ORGANIZATION_IDENTITY } from "@/data/organization";
import { getProductionBySlug } from "@/lib/queries/public";
import { PublicShell } from "@/components/layout/PublicShell";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  DocumentationGallery,
  type GalleryImageItem,
} from "@/components/public/DocumentationGallery";
import { YouTubeEmbedPlayer } from "@/components/public/YouTubeShowcase";
import {
  hasAnyProductionCredits,
  hasMainCredits,
  hasPerformanceTeamCredits,
  hasProductionCrewCredits,
  MAIN_CREDIT_ROLES,
  parseProductionCredits,
  PERFORMANCE_TEAM_ROLES,
  PRODUCTION_CREW_ROLE,
  PRODUCTION_LEAD_ROLES,
} from "@/lib/utils/production-credits";
import type { ProgramCategory } from "@/types/database";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const production = await getProductionBySlug(slug);
  if (!production) {
    return buildPublicMetadata({
      title: "Karya Tidak Ditemukan",
      description: "Arsip pementasan UKM Teater 28 Universitas Siliwangi.",
      path: `/karya/${slug}`,
    });
  }

  const label = CATEGORY_LABELS[production.program_category];
  const titleText = production.title.includes(String(production.year))
    ? production.title
    : `${production.title} (${production.year})`;
  const description =
    production.synopsis?.trim() ||
    `Arsip dokumentasi pementasan ${production.title} (${production.year}), program ${label} UKM Teater 28 Universitas Siliwangi.`;
  const ogImage =
    production.poster_url ||
    production.documentation_images[0] ||
    ORGANIZATION_IDENTITY.heroImagePath;

  return buildPublicMetadata({
    title: titleText,
    description,
    path: `/karya/${production.slug}`,
    image: ogImage,
    imageAlt: `Poster ${production.title}`,
  });
}

const CATEGORY_LABELS: Record<ProgramCategory, string> = {
  "pentas-keliling": "Pentas Keliling",
  resital: "Resital",
  sme: "SME",
  bst: "BST",
  lainnya: "Lainnya",
};

async function KaryaDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const production = await getProductionBySlug(slug);

  if (!production) {
    notFound();
  }

  const programMeta = getProgramByCategory(production.program_category);
  const mainPoster =
    production.poster_url ||
    production.documentation_images[0] ||
    ORGANIZATION_IDENTITY.heroImagePath;

  const credits = parseProductionCredits(production.credits);
  const showDetailCredits = hasAnyProductionCredits(credits);
  const otherPerformanceRoles = PERFORMANCE_TEAM_ROLES.slice(1).filter(
    (role) => credits[role.key].length > 0
  );

  // Foto dokumentasi tambahan di luar poster utama agar tidak tampil ganda
  const extraDocs = production.documentation_images.filter(
    (src) => src && src !== mainPoster
  );

  const galleryImages: GalleryImageItem[] = extraDocs.map((src, idx) => ({
    src,
    alt: `Dokumentasi pementasan ${production.title} #${idx + 1}`,
    caption: `${production.title} (${production.year}) · Dokumentasi ${idx + 1}`,
  }));

  const origin = getSiteOrigin();
  const programTitle =
    programMeta?.title ?? CATEGORY_LABELS[production.program_category];

  return (
    <>
      <JsonLd data={buildProductionJsonLd(origin, production, programTitle)} />
      <JsonLd
        data={buildBreadcrumbJsonLd(origin, [
          { name: "Beranda", path: "/" },
          { name: "Karya & Dokumentasi", path: "/karya" },
          { name: production.title, path: `/karya/${production.slug}` },
        ])}
      />
      {/* 1. HEADER & POSTER UTAMA PALING DEPAN */}
      <section className="bg-canvas pt-24 pb-14 sm:pt-28 sm:pb-16 lg:pt-36 lg:pb-24">
        <div className="editorial-container space-y-8 lg:space-y-12">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-4">
            <Link
              href="/karya"
              className="min-h-[44px] inline-flex items-center text-sm font-medium text-text-secondary hover:text-text-primary transition-colors duration-200"
            >
              ← Arsip Karya
            </Link>

            <div className="flex items-center gap-3 text-xs font-medium">
              {programMeta ? (
                <Link
                  href={`/program/${programMeta.slug}`}
                  className="min-h-[44px] inline-flex items-center text-text-secondary hover:text-accent-red-text transition-colors duration-200"
                >
                  {programMeta.title}
                </Link>
              ) : (
                <span className="text-text-secondary">
                  {CATEGORY_LABELS[production.program_category]}
                </span>
              )}
              <span className="numeric-tabular text-accent-gold">
                {production.year}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-y-8 lg:gap-x-10 items-start">
            {/* Poster Utama (Rasio 4:5 utuh tidak terpotong) */}
            <div className="lg:col-span-5">
              <div className="relative w-full max-w-md mx-auto lg:mx-0 aspect-[4/5] bg-surface-alt overflow-hidden border border-border-subtle">
                <Image
                  src={mainPoster}
                  alt={`Poster utama pementasan ${production.title}`}
                  fill
                  priority
                  sizes="(max-width: 1024px) 92vw, 38vw"
                  className="object-cover object-top"
                />
              </div>
            </div>

            {/* Judul, Catatan Pementasan & Kredit */}
            <div className="lg:col-span-7 space-y-6">
              <h1 className="font-display font-medium text-[34px] sm:text-[46px] lg:text-[56px] leading-[1.04] tracking-[-0.025em] text-text-primary text-balance">
                {production.title}
              </h1>

              {production.synopsis?.trim() ? (
                <p className="text-[15px] sm:text-base lg:text-[17px] leading-[1.74] text-text-secondary whitespace-pre-line max-w-[62ch]">
                  {production.synopsis.trim()}
                </p>
              ) : (
                <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 py-4 border-y border-border-subtle max-w-xl">
                  <div className="space-y-0.5">
                    <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-text-muted">
                      Program
                    </dt>
                    <dd className="text-sm text-text-primary">
                      {programMeta ? programMeta.shortTitle : CATEGORY_LABELS[production.program_category]}
                    </dd>
                  </div>
                  <div className="space-y-0.5">
                    <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-text-muted">
                      Tahun Pentas
                    </dt>
                    <dd className="numeric-tabular text-sm text-accent-gold font-medium">
                      {production.year}
                    </dd>
                  </div>
                  <div className="space-y-0.5">
                    <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-text-muted">
                      Arsip
                    </dt>
                    <dd className="text-sm text-text-primary">
                      {production.youtube_video_id ? "Poster & Video" : "Poster Utama"}
                    </dd>
                  </div>
                </dl>
              )}

              {showDetailCredits ? (
                <div className="pt-4 border-t border-border-subtle space-y-6">
                  <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-accent-gold">
                    Detail Pementasan
                  </h2>

                  {hasMainCredits(credits) ? (
                    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-4">
                      {MAIN_CREDIT_ROLES.filter((role) =>
                        Boolean(credits[role.key])
                      ).map((role) => (
                        <div key={role.key} className="space-y-0.5">
                          <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-text-muted">
                            {role.label}
                          </dt>
                          <dd className="text-sm text-text-primary leading-[1.5]">
                            {credits[role.key]}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}

                  {hasPerformanceTeamCredits(credits) ? (
                    <div className="pt-4 border-t border-border-subtle/70 space-y-4">
                      <h3 className="text-xs font-medium uppercase tracking-[0.14em] text-accent-gold">
                        Tim Pementasan
                      </h3>

                      {credits.aktor.length > 0 ? (
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-text-muted">
                            Aktor
                          </p>
                          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm text-text-primary leading-[1.5]">
                            {credits.aktor.map((name, idx) => (
                              <li key={`${name.toLowerCase()}-${idx}`}>
                                {name}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}

                      {otherPerformanceRoles.length > 0 ? (
                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                          {otherPerformanceRoles.map((role) => (
                            <div key={role.key} className="space-y-1">
                              <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-text-muted">
                                {role.label}
                              </dt>
                              <dd className="text-sm text-text-primary leading-[1.5]">
                                {credits[role.key].join(", ")}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      ) : null}
                    </div>
                  ) : null}

                  {hasProductionCrewCredits(credits) ? (
                    <div className="pt-4 border-t border-border-subtle/70 space-y-4">
                      <h3 className="text-xs font-medium uppercase tracking-[0.14em] text-accent-gold">
                        Tim Keproduksian
                      </h3>

                      {PRODUCTION_LEAD_ROLES.some(
                        (role) => credits[role.key].length > 0
                      ) ? (
                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                          {PRODUCTION_LEAD_ROLES.filter(
                            (role) => credits[role.key].length > 0
                          ).map((role) => (
                            <div key={role.key} className="space-y-1">
                              <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-text-muted">
                                {role.label}
                              </dt>
                              <dd className="text-sm text-text-primary leading-[1.5]">
                                {credits[role.key].join(", ")}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      ) : null}

                      {credits.kerabat_produksi.length > 0 ? (
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-text-muted">
                            {PRODUCTION_CREW_ROLE.label}
                          </p>
                          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm text-text-primary leading-[1.5]">
                            {credits.kerabat_produksi.map((name, idx) => (
                              <li key={`${name.toLowerCase()}-${idx}`}>{name}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  {credits.other.length > 0 ? (
                    <dl className="pt-4 border-t border-border-subtle/70 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                      {credits.other.map((entry) => (
                        <div key={entry.key} className="space-y-0.5">
                          <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-text-muted">
                            {entry.label}
                          </dt>
                          <dd className="text-sm text-text-primary leading-[1.5]">
                            {entry.values.join(", ")}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* 2. VIDEO PEMENTASAN (Bila tersedia) */}
      {production.youtube_video_id ? (
        <section className="bg-surface-alt py-14 sm:py-20 lg:py-24 border-t border-border-subtle">
          <div className="editorial-container space-y-6 lg:space-y-8">
            <h2 className="font-display font-medium text-[28px] sm:text-[34px] leading-[1.12] text-text-primary">
              Rekaman Pementasan
            </h2>

            <div className="max-w-3xl">
              <YouTubeEmbedPlayer
                videoId={production.youtube_video_id}
                title={`Video pementasan ${production.title}`}
              />
            </div>
          </div>
        </section>
      ) : null}

      {/* 3. GALERI DOKUMENTASI TAMBAHAN (Hanya tampil jika ada foto panggung terverifikasi) */}
      {galleryImages.length > 0 ? (
        <section
          className={`${
            production.youtube_video_id ? "bg-canvas" : "bg-surface-alt"
          } py-14 sm:py-20 lg:py-24 border-t border-border-subtle`}
        >
          <div className="editorial-container space-y-6 lg:space-y-8">
            <h2 className="font-display font-medium text-[28px] sm:text-[34px] leading-[1.12] text-text-primary">
              Galeri Dokumentasi
            </h2>

            <DocumentationGallery images={galleryImages} columns={3} />
          </div>
        </section>
      ) : null}
    </>
  );
}

export default function KaryaDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <PublicShell>
      <Suspense
        fallback={
          <section className="bg-canvas pt-28 pb-20">
            <div className="editorial-container text-sm text-text-secondary">
              Memuat detail karya pementasan...
            </div>
          </section>
        }
      >
        <KaryaDetailContent params={params} />
      </Suspense>
    </PublicShell>
  );
}
