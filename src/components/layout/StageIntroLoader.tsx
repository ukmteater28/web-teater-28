"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ORGANIZATION_IDENTITY } from "@/data/organization";

const STORAGE_KEY = "t28_intro_played_v4";

/**
 * Animasi Pembuka Logo UKM Teater 28 berbasis GPU-only (transform + opacity).
 * - Tidak memakai animasi backdrop-filter/blur agar tetap 60/120fps di perangkat mobile.
 * - Siap begitu DOM terurai (`DOMContentLoaded`) tanpa tertahan unduhan video hero.
 * - Tampil sekali per sesi, dapat dilewati seketika dengan klik/ketuk atau Escape.
 */
export function StageIntroLoader() {
  const [phase, setPhase] = useState<"active" | "exiting" | "done">("active");

  const startExit = useCallback(() => {
    setPhase((current) => {
      if (current !== "active") return current;
      try {
        window.sessionStorage.setItem(STORAGE_KEY, "1");
      } catch {
        // Abaikan jika sessionStorage dibatasi browser
      }
      return "exiting";
    });
  }, []);

  useEffect(() => {
    const isActive = document.documentElement.dataset.introActive === "1";
    if (!isActive) {
      const doneTimer = window.setTimeout(() => setPhase("done"), 0);
      return () => window.clearTimeout(doneTimer);
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    let minElapsed = false;
    let domReady = document.readyState !== "loading";

    const tryRelease = () => {
      if (minElapsed && domReady) {
        startExit();
      }
    };

    const minTimer = window.setTimeout(() => {
      minElapsed = true;
      tryRelease();
    }, 600);

    const maxCapTimer = window.setTimeout(() => {
      startExit();
    }, 1050);

    const onDomReady = () => {
      domReady = true;
      tryRelease();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Enter" || event.key === " ") {
        startExit();
      }
    };

    if (!domReady) {
      document.addEventListener("DOMContentLoaded", onDomReady, { once: true });
    }
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxCapTimer);
      document.removeEventListener("DOMContentLoaded", onDomReady);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [startExit]);

  useEffect(() => {
    if (phase !== "exiting") return;

    document.body.style.overflow = "";
    const finishTimer = window.setTimeout(() => {
      delete document.documentElement.dataset.introActive;
      setPhase("done");
    }, 460);

    return () => window.clearTimeout(finishTimer);
  }, [phase]);

  if (phase === "done") {
    return null;
  }

  const isExiting = phase === "exiting";

  return (
    <div
      role="status"
      aria-label="Memuat panggung UKM Teater 28"
      onClick={startExit}
      data-exiting={isExiting ? "true" : "false"}
      className={`stage-intro-overlay fixed inset-0 z-[4000] select-none cursor-pointer items-center justify-center overflow-hidden ${
        isExiting ? "pointer-events-none" : ""
      }`}
    >
      {/* Lapisan Latar Tirai Gelap GPU-Only */}
      <div
        aria-hidden="true"
        className="stage-intro-backdrop absolute inset-0"
      />

      {/* Pusat Logo Murni + Sorot Hangat Tipis */}
      <div className="stage-intro-core relative z-10 flex flex-col items-center justify-center">
        <div
          aria-hidden="true"
          className="stage-intro-spotlight pointer-events-none absolute size-[240px] sm:size-[320px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(231, 168, 89, 0.2) 0%, rgba(186, 22, 12, 0.08) 46%, rgba(12, 10, 9, 0) 72%)",
          }}
        />

        <div className="stage-intro-emblem relative">
          <Image
            src={ORGANIZATION_IDENTITY.logoPath}
            alt="Logo UKM Teater 28 Universitas Siliwangi"
            width={148}
            height={146}
            priority
            sizes="(max-width: 640px) 116px, 148px"
            className="w-[116px] h-auto sm:w-[148px] object-contain"
          />
        </div>
      </div>
    </div>
  );
}
