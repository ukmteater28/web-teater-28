import type { Achievement, AchievementLevel } from "@/types/database";

export interface AchievementLevelOption {
  value: AchievementLevel;
  label: string;
}

export const ACHIEVEMENT_LEVELS: readonly AchievementLevelOption[] = [
  { value: "internasional", label: "Internasional" },
  { value: "nasional", label: "Nasional" },
  { value: "provinsi", label: "Provinsi" },
  { value: "kota", label: "Kota / Kabupaten" },
  { value: "kampus", label: "Kampus" },
];

export const ACHIEVEMENT_LEVEL_LABELS: Record<AchievementLevel, string> = {
  internasional: "Internasional",
  nasional: "Nasional",
  provinsi: "Provinsi",
  kota: "Kota / Kabupaten",
  kampus: "Kampus",
};

export interface AchievementYearGroup {
  year: number;
  items: Achievement[];
}

/**
 * Mengelompokkan prestasi berdasarkan tahun (terbaru lebih dulu),
 * dengan urutan di dalam tahun menurut display_order ASC lalu created_at DESC.
 */
export function groupAchievementsByYear(
  items: Achievement[]
): AchievementYearGroup[] {
  const byYear = new Map<number, Achievement[]>();

  for (const item of items) {
    const existing = byYear.get(item.year);
    if (existing) {
      existing.push(item);
    } else {
      byYear.set(item.year, [item]);
    }
  }

  return Array.from(byYear.entries())
    .sort(([yearA], [yearB]) => yearB - yearA)
    .map(([year, groupItems]) => ({
      year,
      items: [...groupItems].sort((a, b) => {
        if (a.display_order !== b.display_order) {
          return a.display_order - b.display_order;
        }
        const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
        return timeB - timeA;
      }),
    }));
}
