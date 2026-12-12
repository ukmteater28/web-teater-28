import { Suspense } from "react";
import { connection } from "next/server";
import {
  buildBreadcrumbJsonLd,
  buildPublicMetadata,
  getSiteOrigin,
} from "@/lib/seo";
import { getGalleryPhotos } from "@/lib/queries/public";
import { PublicShell } from "@/components/layout/PublicShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { GalleryMasonry } from "@/components/public/GalleryMasonry";

export const metadata = buildPublicMetadata({
  title: "Galeri",
  description:
    "Galeri foto dokumentasi latihan, belakang panggung, pentas, dan momen kebersamaan UKM Teater 28 Universitas Siliwangi.",
  path: "/galeri",
});

async function GalleryContent() {
  await connection();
  const photos = await getGalleryPhotos();
  return <GalleryMasonry photos={photos} />;
}

export default function GaleriPage() {
  return (
    <PublicShell>
      <section className="bg-canvas pt-24 pb-10 sm:pt-28 sm:pb-14 lg:pt-36 lg:pb-16">
        <div className="editorial-container space-y-3 max-w-3xl">
          <h1 className="font-display font-medium text-[38px] sm:text-[52px] lg:text-[66px] leading-[1.02] tracking-[-0.025em] text-text-primary text-balance">
            Galeri
          </h1>
          <p className="text-[15px] sm:text-base lg:text-[17px] leading-[1.68] text-text-secondary max-w-[58ch]">
            Rekaman visual latihan, suasana belakang panggung, proses kreatif,
            dan kebersamaan anggota UKM Teater 28 Universitas Siliwangi.
          </p>
        </div>
      </section>

      <section className="bg-surface-alt py-12 sm:py-16 lg:py-24 border-t border-border-subtle">
        <div className="editorial-container">
          <Suspense
            fallback={
              <div className="py-8 border-y border-border-subtle text-sm text-text-secondary">
                Memuat koleksi foto galeri UKM Teater 28...
              </div>
            }
          >
            <GalleryContent />
          </Suspense>
        </div>
      </section>

      <JsonLd
        data={buildBreadcrumbJsonLd(getSiteOrigin(), [
          { name: "Beranda", path: "/" },
          { name: "Galeri", path: "/galeri" },
        ])}
      />
    </PublicShell>
  );
}
