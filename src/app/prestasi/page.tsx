import { Suspense } from "react";
import { connection } from "next/server";
import {
  buildBreadcrumbJsonLd,
  buildPublicMetadata,
  getSiteOrigin,
} from "@/lib/seo";
import { getAchievements } from "@/lib/queries/public";
import { PublicShell } from "@/components/layout/PublicShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { AchievementsTimeline } from "@/components/public/AchievementsTimeline";

export const metadata = buildPublicMetadata({
  title: "Prestasi",
  description:
    "Catatan kronologis prestasi dan penghargaan UKM Teater 28 Universitas Siliwangi di tingkat kampus, kota, provinsi, nasional, hingga internasional.",
  path: "/prestasi",
});

async function AchievementsContent() {
  await connection();
  const achievements = await getAchievements();
  return <AchievementsTimeline achievements={achievements} />;
}

export default function PrestasiPage() {
  return (
    <PublicShell>
      <section className="bg-canvas pt-24 pb-10 sm:pt-28 sm:pb-14 lg:pt-36 lg:pb-16">
        <div className="editorial-container space-y-3 max-w-3xl">
          <h1 className="font-display font-medium text-[38px] sm:text-[52px] lg:text-[66px] leading-[1.02] tracking-[-0.025em] text-text-primary text-balance">
            Prestasi
          </h1>
          <p className="text-[15px] sm:text-base lg:text-[17px] leading-[1.68] text-text-secondary max-w-[58ch]">
            Jejak penghargaan dan pencapaian UKM Teater 28 Universitas Siliwangi
            lintas tahun dari tingkat kampus hingga nasional dan internasional.
          </p>
        </div>
      </section>

      <section className="bg-surface-alt py-12 sm:py-16 lg:py-24 border-t border-border-subtle">
        <div className="editorial-container">
          <Suspense
            fallback={
              <div className="py-8 border-y border-border-subtle text-sm text-text-secondary">
                Memuat linimasa prestasi UKM Teater 28...
              </div>
            }
          >
            <AchievementsContent />
          </Suspense>
        </div>
      </section>

      <JsonLd
        data={buildBreadcrumbJsonLd(getSiteOrigin(), [
          { name: "Beranda", path: "/" },
          { name: "Prestasi", path: "/prestasi" },
        ])}
      />
    </PublicShell>
  );
}
