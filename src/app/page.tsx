import { Suspense } from "react";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import { buildPublicMetadata } from "@/lib/seo";
import {
  ORGANIZATION_IDENTITY,
  ORGANIZATION_INTRO,
  PROGRAMS,
  STANISLAVSKI_QUOTE,
  TEAM_DIMENSIONS,
} from "@/data/organization";
import {
  getCachedActiveTicketingEvent,
  getGalleryPhotos,
  getProductions,
} from "@/lib/queries/public";
import { getYouTubePlaylistVideos } from "@/lib/services/youtube";
import { PublicShell } from "@/components/layout/PublicShell";
import { HomeHero } from "@/components/public/HomeHero";
import {
  ProgramPillarsSection,
  type ProgramPillarItem,
} from "@/components/public/ProgramPillarsSection";
import { YouTubeShowcase } from "@/components/public/YouTubeShowcase";
import { GalleryMasonry } from "@/components/public/GalleryMasonry";

export const metadata = buildPublicMetadata({
  title: "Teater 28 — UKM Teater 28 Universitas Siliwangi",
  absoluteTitle: true,
  description:
    "Website resmi Teater 28 (UKM Teater 28 Universitas Siliwangi). Profil organisasi sejak 1990, program kerja, arsip dokumentasi pementasan, Bank Naskah terbuka, dan pemesanan tiket resmi.",
  path: "/",
  imageAlt: "UKM Teater 28 Universitas Siliwangi",
});

function formatSessionShortWib(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

function DefaultHomeHeroActions() {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <a href="#program" className="btn-primary-action">
        Program kerja
      </a>
      <Link href="/tentang" className="editorial-arrow-link">
        Profil &amp; kepengurusan
      </Link>
    </div>
  );
}

async function HomeHeroActiveEventSlot() {
  await connection();
  const activeEvent = await getCachedActiveTicketingEvent();

  if (!activeEvent) {
    return <DefaultHomeHeroActions />;
  }

  const nextSessionLabel = formatSessionShortWib(
    activeEvent.next_session_datetime
  );

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-border-control bg-canvas/95 p-4 sm:px-5 sm:py-4 max-w-2xl">
      <div className="space-y-1 min-w-0">
        <div className="flex items-center gap-2 text-xs font-medium text-accent-gold">
          <span className="inline-block size-1.5 rounded-full bg-accent-gold" />
          <span>Penjualan dibuka</span>
          <span className="numeric-tabular text-text-secondary">
            · Sisa {activeEvent.total_remaining_quota} tiket
          </span>
        </div>
        <p className="font-display font-medium text-xl sm:text-2xl leading-[1.15] text-text-primary">
          {activeEvent.title}
        </p>
        <p className="text-xs leading-[1.5] text-text-secondary">
          {activeEvent.venue || "Panggung Utama"}
          {nextSessionLabel ? ` · ${nextSessionLabel} WIB` : ""}
        </p>
      </div>

      <Link
        href={`/event/${activeEvent.slug}`}
        className="btn-primary-action w-full sm:w-auto shrink-0"
      >
        Pesan tiket
      </Link>
    </div>
  );
}

function PlaylistSectionSkeleton() {
  return (
    <section
      id="playlist"
      aria-labelledby="playlist-heading"
      className="scroll-mt-20 bg-surface-alt border-t border-border-subtle py-16 sm:py-24 lg:py-32"
    >
      <div className="editorial-container space-y-8 lg:space-y-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border-subtle pb-6">
          <div className="space-y-2">
            <h2
              id="playlist-heading"
              className="font-display font-medium text-[32px] sm:text-[40px] lg:text-[48px] leading-[1.06] tracking-[-0.02em] text-text-primary"
            >
              Rekaman pementasan
            </h2>
            <p className="text-sm sm:text-[15px] text-text-secondary max-w-[54ch] leading-[1.6]">
              Pentas Keliling, Monolog, dan Ujian Resital langsung dari kanal
              YouTube UKM Teater 28.
            </p>
          </div>

          <Link
            href="/karya"
            className="editorial-arrow-link shrink-0 self-start sm:self-end"
          >
            Arsip poster &amp; karya
          </Link>
        </div>

        <div className="py-6 border-y border-border-subtle text-sm text-text-secondary">
          Memuat daftar rekaman pementasan YouTube...
        </div>
      </div>
    </section>
  );
}

async function HomePlaylistSection() {
  await connection();

  const [productions, youtubeFeed] = await Promise.all([
    getProductions({ limit: 50 }),
    getYouTubePlaylistVideos(),
  ]);

  const compactFeed = {
    ...youtubeFeed,
    videos: youtubeFeed.videos.map((video) => ({
      ...video,
      description: "",
    })),
  };

  return (
    <section
      id="playlist"
      aria-labelledby="playlist-heading"
      className="scroll-mt-20 bg-surface-alt border-t border-border-subtle py-16 sm:py-24 lg:py-32"
    >
      <div className="editorial-container space-y-8 lg:space-y-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border-subtle pb-6">
          <div className="space-y-2">
            <h2
              id="playlist-heading"
              className="font-display font-medium text-[32px] sm:text-[40px] lg:text-[48px] leading-[1.06] tracking-[-0.02em] text-text-primary"
            >
              Rekaman pementasan
            </h2>
            <p className="text-sm sm:text-[15px] text-text-secondary max-w-[54ch] leading-[1.6]">
              Pentas Keliling, Monolog, dan Ujian Resital langsung dari kanal
              YouTube UKM Teater 28.
            </p>
          </div>

          <Link
            href="/karya"
            className="editorial-arrow-link shrink-0 self-start sm:self-end"
          >
            Arsip {productions.length} poster &amp; karya
          </Link>
        </div>

        <YouTubeShowcase feed={compactFeed} compactHome />
      </div>
    </section>
  );
}

async function HomeGallerySection() {
  await connection();
  const galleryPhotos = await getGalleryPhotos(8);

  if (galleryPhotos.length === 0) {
    return null;
  }

  return (
    <section
      id="galeri"
      aria-labelledby="galeri-heading"
      className="scroll-mt-20 bg-canvas border-t border-border-subtle py-16 sm:py-24 lg:py-32"
    >
      <div className="editorial-container space-y-8 lg:space-y-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border-subtle pb-6">
          <div className="space-y-2">
            <h2
              id="galeri-heading"
              className="font-display font-medium text-[32px] sm:text-[40px] lg:text-[48px] leading-[1.06] tracking-[-0.02em] text-text-primary"
            >
              Galeri
            </h2>
            <p className="text-sm sm:text-[15px] text-text-secondary max-w-[54ch] leading-[1.6]">
              Cuplikan momen latihan, belakang panggung, dan kebersamaan UKM
              Teater 28.
            </p>
          </div>

          <Link
            href="/galeri"
            className="editorial-arrow-link shrink-0 self-start sm:self-end"
          >
            Lihat seluruh galeri
          </Link>
        </div>

        <GalleryMasonry photos={galleryPhotos} compact />
      </div>
    </section>
  );
}

const STATIC_HERO_REEL_IMAGES = [
  ORGANIZATION_IDENTITY.heroImagePath,
  ...PROGRAMS.map((p) => p.coverImage),
].slice(0, 4);

const STATIC_PROGRAM_PILLARS: ProgramPillarItem[] = PROGRAMS.map((program) => ({
  slug: program.slug,
  orderLabel: program.orderLabel,
  title: program.title,
  summary: program.summary,
  imageSrc: program.coverImage,
  imageAlt: `Dokumentasi program ${program.title} UKM Teater 28`,
}));

const CREATIVE_DIMENSIONS = TEAM_DIMENSIONS.filter((dim) => dim.key !== "inti");

export default function HomePage() {
  return (
    <PublicShell>
      <HomeHero
        videoSrc={ORGANIZATION_IDENTITY.heroVideoPath}
        posterSrc={ORGANIZATION_IDENTITY.heroImagePath}
        posterAlt="Dokumentasi pementasan UKM Teater 28 Universitas Siliwangi"
        reelImages={STATIC_HERO_REEL_IMAGES}
        actionSlot={
          <Suspense fallback={<DefaultHomeHeroActions />}>
            <HomeHeroActiveEventSlot />
          </Suspense>
        }
        slogan={ORGANIZATION_IDENTITY.slogan}
        tagline={ORGANIZATION_IDENTITY.tagline}
      />

      <section
        id="pengenalan"
        aria-labelledby="pengenalan-heading"
        className="scroll-mt-20 relative z-20 -mt-1 pt-20 pb-20 sm:pt-24 sm:pb-24 lg:pt-32 lg:pb-32"
        style={{
          background:
            "linear-gradient(to bottom, #0C0A09 0%, #0C0A09 10%, #100E0C 34%, #151210 62%, #151210 100%)",
        }}
      >
        <div className="editorial-container space-y-12 lg:space-y-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-y-8 lg:gap-x-12 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2">
                <p className="numeric-tabular text-xs font-medium text-accent-gold">
                  Berdiri 28 Oktober 1990
                </p>
                <h2
                  id="pengenalan-heading"
                  className="font-display font-medium text-[32px] sm:text-[42px] lg:text-[50px] leading-[1.04] tracking-[-0.02em] text-text-primary text-balance"
                >
                  Tentang UKM Teater 28
                </h2>
              </div>

              <div className="relative w-full aspect-[4/3] overflow-hidden bg-canvas border border-border-subtle">
                <Image
                  src="/images/tentang-beranda.jpg"
                  alt="Dokumentasi panggung UKM Teater 28 Universitas Siliwangi"
                  fill
                  sizes="(max-width: 1024px) 94vw, 36vw"
                  className="object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 lg:pt-8 space-y-7">
              <div className="space-y-4 text-[15px] sm:text-base leading-[1.74] text-text-secondary max-w-[60ch]">
                {ORGANIZATION_INTRO.paragraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              <blockquote className="border-t border-border-subtle pt-5 max-w-[54ch] space-y-1.5">
                <p className="font-display italic text-xl sm:text-2xl leading-[1.35] text-text-primary">
                  “{STANISLAVSKI_QUOTE.text}”
                </p>
                <footer className="text-xs text-text-muted">
                  {STANISLAVSKI_QUOTE.author} · {STANISLAVSKI_QUOTE.translation}
                </footer>
              </blockquote>

              <div className="pt-4 border-t border-border-subtle flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-text-muted">
                  <span className="font-medium text-accent-gold">Empat dimensi</span>
                  {CREATIVE_DIMENSIONS.map((dim) => (
                    <span key={dim.key} className="text-text-secondary">
                      {dim.shortLabel}
                    </span>
                  ))}
                </div>

                <Link href="/tentang" className="editorial-arrow-link">
                  Sejarah 1990 &amp; kepengurusan
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ProgramPillarsSection pillars={STATIC_PROGRAM_PILLARS} />

      <Suspense fallback={<PlaylistSectionSkeleton />}>
        <HomePlaylistSection />
      </Suspense>

      <Suspense fallback={null}>
        <HomeGallerySection />
      </Suspense>
    </PublicShell>
  );
}
