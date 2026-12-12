"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { GalleryPhoto } from "@/types/database";

interface GalleryMasonryProps {
  photos: GalleryPhoto[];
  compact?: boolean;
}

export function GalleryMasonry({
  photos,
  compact = false,
}: GalleryMasonryProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const total = photos.length;
  const activePhoto =
    activeIndex !== null && activeIndex >= 0 && activeIndex < total
      ? photos[activeIndex]
      : null;

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveIndex(null);
      } else if (e.key === "ArrowLeft" && total > 1) {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + total) % total
        );
      } else if (e.key === "ArrowRight" && total > 1) {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % total
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, total]);

  if (photos.length === 0) {
    return (
      <div className="border-t border-border-subtle pt-8 max-w-xl space-y-4">
        <h2 className="font-display font-medium text-2xl sm:text-3xl text-text-primary leading-[1.18]">
          Galeri foto sedang disusun
        </h2>
        <p className="text-sm sm:text-[15px] text-text-secondary leading-[1.7]">
          Koleksi foto latihan, belakang panggung, dan momen kebersamaan UKM
          Teater 28 Universitas Siliwangi akan segera ditampilkan di sini.
        </p>
        <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/karya" className="editorial-arrow-link">
            Lihat arsip pementasan
          </Link>
          <Link href="/program" className="editorial-arrow-link">
            Jelajahi program kerja
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 lg:space-y-8">
      {!compact ? (
        <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-4">
          <p className="text-xs uppercase tracking-[0.14em] text-accent-gold font-medium">
            Momen &amp; Dokumentasi
          </p>
          <p className="numeric-tabular text-xs text-text-muted">
            {photos.length} foto
          </p>
        </div>
      ) : null}

      <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 sm:gap-4">
        {photos.map((photo, index) => (
          <figure
            key={photo.id}
            className="mb-3 sm:mb-4 break-inside-avoid space-y-1.5"
          >
            <button
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={
                photo.caption
                  ? `Perbesar foto: ${photo.caption}`
                  : `Perbesar foto galeri #${index + 1}`
              }
              className="group block w-full overflow-hidden border border-border-subtle bg-canvas text-left focus-visible:outline-2 focus-visible:outline-accent-gold"
            >
              <Image
                src={photo.image_url}
                alt={photo.caption || `Dokumentasi galeri UKM Teater 28 #${index + 1}`}
                width={photo.width ?? 1200}
                height={photo.height ?? 900}
                sizes="(max-width: 640px) 48vw, (max-width: 1024px) 32vw, 24vw"
                className="w-full h-auto block transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
              />
            </button>
            {photo.caption ? (
              <figcaption className="text-xs text-text-secondary leading-[1.45] px-0.5">
                {photo.caption}
              </figcaption>
            ) : null}
          </figure>
        ))}
      </div>

      {/* Lightbox Pratinjau Foto Galeri */}
      {activePhoto !== null && activeIndex !== null ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.caption || `Pratinjau foto ${activeIndex + 1}`}
          onClick={() => setActiveIndex(null)}
          className="fixed inset-0 z-50 bg-canvas/92 backdrop-blur-sm p-4 sm:p-8 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl border border-border-strong bg-surface-alt p-4 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-3">
              <p className="numeric-tabular text-xs font-medium uppercase tracking-[0.12em] text-accent-gold">
                {activeIndex + 1} / {total}
              </p>

              <div className="flex items-center gap-2">
                {total > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex((prev) =>
                          prev === null ? 0 : (prev - 1 + total) % total
                        )
                      }
                      className="min-h-[44px] px-3 border border-border-subtle text-xs uppercase tracking-[0.08em] text-text-secondary hover:border-border-strong hover:text-text-primary"
                    >
                      ← Sebelumnya
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex((prev) =>
                          prev === null ? 0 : (prev + 1) % total
                        )
                      }
                      className="min-h-[44px] px-3 border border-border-subtle text-xs uppercase tracking-[0.08em] text-text-secondary hover:border-border-strong hover:text-text-primary"
                    >
                      Berikutnya →
                    </button>
                  </>
                ) : null}
                <button
                  type="button"
                  onClick={() => setActiveIndex(null)}
                  className="min-h-[44px] px-3.5 border border-border-strong text-xs uppercase tracking-[0.08em] text-text-primary hover:border-accent-red hover:text-accent-red"
                >
                  Tutup
                </button>
              </div>
            </div>

            <div className="relative w-full h-[64vh] sm:h-[70vh] bg-canvas overflow-hidden">
              <Image
                src={activePhoto.image_url}
                alt={activePhoto.caption || `Foto galeri UKM Teater 28 #${activeIndex + 1}`}
                fill
                sizes="(max-width: 768px) 94vw, 896px"
                className="object-contain"
              />
            </div>

            {activePhoto.caption ? (
              <p className="text-xs sm:text-sm text-text-secondary leading-[1.6] pt-1">
                {activePhoto.caption}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
