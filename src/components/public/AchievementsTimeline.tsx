"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ACHIEVEMENT_LEVELS,
  ACHIEVEMENT_LEVEL_LABELS,
  groupAchievementsByYear,
} from "@/lib/utils/achievements";
import type { Achievement, AchievementLevel } from "@/types/database";

interface AchievementsTimelineProps {
  achievements: Achievement[];
}

type LevelFilter = "all" | AchievementLevel;

export function AchievementsTimeline({
  achievements,
}: AchievementsTimelineProps) {
  const [selectedLevel, setSelectedLevel] = useState<LevelFilter>("all");
  const [lightboxItem, setLightboxItem] = useState<Achievement | null>(null);

  useEffect(() => {
    if (!lightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxItem(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxItem]);

  const levelCounts = useMemo(() => {
    const counts = new Map<AchievementLevel, number>();
    for (const item of achievements) {
      counts.set(item.level, (counts.get(item.level) ?? 0) + 1);
    }
    return counts;
  }, [achievements]);

  const visibleLevels = useMemo(
    () => ACHIEVEMENT_LEVELS.filter((opt) => (levelCounts.get(opt.value) ?? 0) > 0),
    [levelCounts]
  );

  const filtered = useMemo(
    () =>
      selectedLevel === "all"
        ? achievements
        : achievements.filter((item) => item.level === selectedLevel),
    [achievements, selectedLevel]
  );

  const yearGroups = useMemo(() => groupAchievementsByYear(filtered), [filtered]);

  const yearRangeLabel = useMemo(() => {
    if (yearGroups.length === 0) return "";
    const newest = yearGroups[0].year;
    const oldest = yearGroups[yearGroups.length - 1].year;
    return newest === oldest ? String(newest) : `${oldest}–${newest}`;
  }, [yearGroups]);

  if (achievements.length === 0) {
    return (
      <div className="border-t border-border-subtle pt-8 max-w-xl space-y-4">
        <h2 className="font-display font-medium text-2xl sm:text-3xl text-text-primary leading-[1.18]">
          Catatan prestasi sedang disusun
        </h2>
        <p className="text-sm sm:text-[15px] text-text-secondary leading-[1.7]">
          Daftar penghargaan dan prestasi UKM Teater 28 Universitas Siliwangi
          akan segera diperbarui secara berkala.
        </p>
        <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/karya" className="editorial-arrow-link">
            Lihat arsip pementasan
          </Link>
          <Link href="/tentang" className="editorial-arrow-link">
            Profil &amp; sejarah 1990
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 lg:space-y-10">
      {/* Bar Filter Tingkat + Ringkasan Tahun */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border-subtle">
        <div
          role="tablist"
          aria-label="Filter tingkat prestasi"
          className="flex flex-nowrap items-center gap-x-6 overflow-x-auto no-scrollbar -mx-5 px-5 sm:mx-0 sm:px-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedLevel === "all"}
            onClick={() => setSelectedLevel("all")}
            className={`shrink-0 whitespace-nowrap min-h-[44px] pb-3 text-sm font-medium border-b-2 transition-colors duration-200 -mb-[1px] ${
              selectedLevel === "all"
                ? "border-accent-red text-text-primary"
                : "border-transparent text-text-secondary hover:text-text-primary"
            }`}
          >
            <span>Semua</span>
            <span className="numeric-tabular ml-1.5 text-[11px] text-text-muted">
              ({achievements.length})
            </span>
          </button>

          {visibleLevels.map((opt) => {
            const isActive = selectedLevel === opt.value;
            const count = levelCounts.get(opt.value) ?? 0;

            return (
              <button
                key={opt.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedLevel(opt.value)}
                className={`shrink-0 whitespace-nowrap min-h-[44px] pb-3 text-sm font-medium border-b-2 transition-colors duration-200 -mb-[1px] ${
                  isActive
                    ? "border-accent-red text-text-primary"
                    : "border-transparent text-text-secondary hover:text-text-primary"
                }`}
              >
                <span>{opt.label}</span>
                <span className="numeric-tabular ml-1.5 text-[11px] text-text-muted">
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        <p className="numeric-tabular pb-3 text-xs text-text-muted shrink-0">
          {filtered.length} prestasi
          {yearRangeLabel ? ` · ${yearRangeLabel}` : ""}
        </p>
      </div>

      {/* Linimasa Kronologis per Tahun */}
      <div className="divide-y divide-border-subtle border-b border-border-subtle">
        {yearGroups.map((group) => (
          <section
            key={group.year}
            aria-labelledby={`tahun-${group.year}`}
            className="py-8 lg:py-12 first:pt-2 grid grid-cols-1 lg:grid-cols-12 gap-y-5 lg:gap-x-10 items-start"
          >
            <div className="lg:col-span-3 lg:sticky lg:top-28 space-y-1">
              <h2
                id={`tahun-${group.year}`}
                className="font-display numeric-tabular font-medium text-[34px] sm:text-[42px] lg:text-[48px] leading-none tracking-[-0.02em] text-accent-gold"
              >
                {group.year}
              </h2>
              <p className="numeric-tabular text-xs text-text-muted">
                {group.items.length} prestasi
              </p>
            </div>

            <ol className="lg:col-span-9 divide-y divide-border-subtle/70 border-t lg:border-t-0 border-border-subtle/70">
              {group.items.map((item) => {
                const isHighTier =
                  item.level === "internasional" || item.level === "nasional";

                return (
                  <li
                    key={item.id}
                    className="py-5 first:pt-4 lg:first:pt-0 last:pb-0"
                  >
                    <div
                      className={
                        item.photo_url
                          ? "flex flex-col sm:flex-row sm:items-start justify-between gap-4 sm:gap-6"
                          : undefined
                      }
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <p
                          className={`text-[11px] font-medium uppercase tracking-[0.14em] ${
                            isHighTier ? "text-accent-gold" : "text-text-muted"
                          }`}
                        >
                          {ACHIEVEMENT_LEVEL_LABELS[item.level]}
                        </p>
                        <h3 className="font-display font-medium text-xl sm:text-2xl leading-[1.2] text-text-primary">
                          {item.title}
                        </h3>
                        <p className="text-sm sm:text-[15px] text-text-secondary leading-[1.6]">
                          {item.event_name}
                        </p>
                      </div>

                      {item.photo_url ? (
                        <button
                          type="button"
                          onClick={() => setLightboxItem(item)}
                          aria-label={`Perbesar foto ${item.title}`}
                          className="group relative block w-full sm:w-44 md:w-52 aspect-[4/3] shrink-0 overflow-hidden border border-border-subtle bg-canvas text-left"
                        >
                          <Image
                            src={item.photo_url}
                            alt={`Dokumentasi prestasi ${item.title} (${item.year})`}
                            fill
                            sizes="(max-width: 640px) 92vw, 208px"
                            className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                          />
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>

      {/* Lightbox Pratinjau Foto Prestasi */}
      {lightboxItem?.photo_url ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Dokumentasi ${lightboxItem.title}`}
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-50 bg-canvas/92 backdrop-blur-sm p-4 sm:p-8 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl border border-border-strong bg-surface-alt p-4 sm:p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-4 border-b border-border-subtle pb-3">
              <div className="space-y-1 min-w-0">
                <p className="numeric-tabular text-[11px] font-medium uppercase tracking-[0.14em] text-accent-gold">
                  {ACHIEVEMENT_LEVEL_LABELS[lightboxItem.level]} ·{" "}
                  {lightboxItem.year}
                </p>
                <h3 className="font-display font-medium text-xl sm:text-2xl text-text-primary leading-[1.2]">
                  {lightboxItem.title}
                </h3>
                <p className="text-xs sm:text-sm text-text-secondary">
                  {lightboxItem.event_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                className="min-h-[44px] px-3.5 border border-border-strong text-xs uppercase tracking-[0.08em] text-text-primary hover:border-accent-red hover:text-accent-red shrink-0"
              >
                Tutup
              </button>
            </div>

            <div className="relative w-full aspect-[4/3] max-h-[72vh] bg-canvas overflow-hidden">
              <Image
                src={lightboxItem.photo_url}
                alt={`Dokumentasi prestasi ${lightboxItem.title} (${lightboxItem.year})`}
                fill
                sizes="(max-width: 768px) 92vw, 768px"
                className="object-contain"
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
