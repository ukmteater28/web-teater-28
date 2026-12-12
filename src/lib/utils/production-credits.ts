export type PerformanceTeamRoleKey =
  | "aktor"
  | "artistik"
  | "lighting"
  | "musik"
  | "makeup_kostum";

export type MainCreditRoleKey =
  | "sutradara"
  | "asisten_sutradara"
  | "penulis_naskah";

export interface PerformanceTeamRoleDefinition {
  key: PerformanceTeamRoleKey;
  label: string;
  placeholder: string;
  legacyKeys: readonly string[];
}

export const MAIN_CREDIT_ROLES: ReadonlyArray<{
  key: MainCreditRoleKey;
  label: string;
  placeholder: string;
}> = [
  {
    key: "sutradara",
    label: "Sutradara",
    placeholder: "Nama sutradara",
  },
  {
    key: "asisten_sutradara",
    label: "Asisten Sutradara",
    placeholder: "Nama asisten sutradara",
  },
  {
    key: "penulis_naskah",
    label: "Penulis Naskah",
    placeholder: "Nama penulis naskah",
  },
];

/**
 * Urutan baku Tim Pementasan: Aktor selalu berada di posisi pertama.
 */
export const PERFORMANCE_TEAM_ROLES: readonly PerformanceTeamRoleDefinition[] = [
  {
    key: "aktor",
    label: "Aktor",
    placeholder: "Contoh: Raka Pratama",
    legacyKeys: [],
  },
  {
    key: "artistik",
    label: "Kerabat Artistik",
    placeholder: "Nama kerabat artistik",
    legacyKeys: ["penata_artistik"],
  },
  {
    key: "lighting",
    label: "Lighting",
    placeholder: "Nama penata / kru lighting",
    legacyKeys: ["penata_cahaya", "penata_lampu"],
  },
  {
    key: "musik",
    label: "Musik",
    placeholder: "Nama pemusik / penata musik",
    legacyKeys: ["penata_musik"],
  },
  {
    key: "makeup_kostum",
    label: "Makeup & Kostum",
    placeholder: "Nama tim makeup & kostum",
    legacyKeys: ["tata_rias_kostum", "rias_kostum", "kostum"],
  },
];

export const PRODUCTION_LEAD_ROLES: ReadonlyArray<{
  key: "pimpinan_produksi" | "stage_manager";
  label: string;
  placeholder: string;
  legacyKeys: readonly string[];
}> = [
  {
    key: "pimpinan_produksi",
    label: "Pimpinan Produksi",
    placeholder: "Nama pimpinan produksi",
    legacyKeys: ["pimprod"],
  },
  {
    key: "stage_manager",
    label: "Stage Manager",
    placeholder: "Nama stage manager",
    legacyKeys: ["manajer_panggung"],
  },
];

export type ProductionLeadRoleKey = (typeof PRODUCTION_LEAD_ROLES)[number]["key"];
export type ProductionCrewRoleKey = ProductionLeadRoleKey | "kerabat_produksi";

export const PRODUCTION_CREW_ROLE = {
  key: "kerabat_produksi",
  label: "Kerabat Produksi",
  placeholder: "Tambahkan nama kerabat produksi (bisa tempel banyak nama)",
  legacyKeys: ["tim_produksi"],
} as const;

export interface OtherCreditEntry {
  key: string;
  label: string;
  values: string[];
}

export interface StructuredProductionCredits {
  sutradara: string;
  asisten_sutradara: string;
  penulis_naskah: string;
  aktor: string[];
  artistik: string[];
  lighting: string[];
  musik: string[];
  makeup_kostum: string[];
  pimpinan_produksi: string[];
  stage_manager: string[];
  kerabat_produksi: string[];
  other: OtherCreditEntry[];
}

function dedupeCaseInsensitive(items: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const lowered = trimmed.toLowerCase();
    if (seen.has(lowered)) continue;
    seen.add(lowered);
    result.push(trimmed);
  }
  return result;
}

/**
 * Memecah teks input berpemisah baris baru, koma, atau titik koma menjadi daftar nama unik.
 */
export function splitNamesFromText(input: string): string[] {
  if (!input) return [];
  return dedupeCaseInsensitive(input.split(/[\r\n,;]+/));
}

/**
 * Menormalkan nilai mentah JSONB (`string | string[]`) menjadi daftar nama unik.
 */
export function normalizeNameList(
  value: string | string[] | undefined
): string[] {
  if (Array.isArray(value)) {
    return dedupeCaseInsensitive(
      value.filter((item): item is string => typeof item === "string")
    );
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (/[\r\n;]/.test(trimmed)) {
      return dedupeCaseInsensitive(trimmed.split(/[\r\n;]+/));
    }
    return [trimmed];
  }
  return [];
}

/**
 * Menormalkan nilai kredit tunggal (`sutradara`, `asisten_sutradara`, `penulis_naskah`).
 */
export function normalizeSingleText(
  value: string | string[] | undefined
): string {
  if (Array.isArray(value)) {
    return dedupeCaseInsensitive(
      value.filter((item): item is string => typeof item === "string")
    ).join(", ");
  }
  if (typeof value === "string") {
    return value.trim();
  }
  return "";
}

function formatCreditKeyLabel(key: string): string {
  return key
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function resolveListField(
  raw: Record<string, string | string[]>,
  canonicalKey: string,
  legacyKeys: readonly string[]
): string[] {
  const direct = normalizeNameList(raw[canonicalKey]);
  if (direct.length > 0) return direct;

  for (const legacyKey of legacyKeys) {
    const fallback = normalizeNameList(raw[legacyKey]);
    if (fallback.length > 0) return fallback;
  }
  return [];
}

const KNOWN_CREDIT_KEYS = new Set<string>([
  ...MAIN_CREDIT_ROLES.map((r) => r.key),
  ...PERFORMANCE_TEAM_ROLES.flatMap((r) => [r.key, ...r.legacyKeys]),
  ...PRODUCTION_LEAD_ROLES.flatMap((r) => [r.key, ...r.legacyKeys]),
  PRODUCTION_CREW_ROLE.key,
  ...PRODUCTION_CREW_ROLE.legacyKeys,
]);

/**
 * Mengurai `productions.credits` menjadi struktur 3 bagian dengan kompatibilitas key lama.
 */
export function parseProductionCredits(
  raw: Record<string, string | string[]> | null | undefined
): StructuredProductionCredits {
  const source = raw && typeof raw === "object" ? raw : {};

  const other: OtherCreditEntry[] = [];
  for (const [key, value] of Object.entries(source)) {
    if (KNOWN_CREDIT_KEYS.has(key)) continue;
    const values = normalizeNameList(value);
    if (values.length > 0) {
      other.push({
        key,
        label: formatCreditKeyLabel(key),
        values,
      });
    }
  }

  return {
    sutradara: normalizeSingleText(source.sutradara),
    asisten_sutradara: normalizeSingleText(source.asisten_sutradara),
    penulis_naskah: normalizeSingleText(source.penulis_naskah),
    aktor: resolveListField(source, "aktor", []),
    artistik: resolveListField(source, "artistik", ["penata_artistik"]),
    lighting: resolveListField(source, "lighting", [
      "penata_cahaya",
      "penata_lampu",
    ]),
    musik: resolveListField(source, "musik", ["penata_musik"]),
    makeup_kostum: resolveListField(source, "makeup_kostum", [
      "tata_rias_kostum",
      "rias_kostum",
      "kostum",
    ]),
    pimpinan_produksi: resolveListField(source, "pimpinan_produksi", [
      "pimprod",
    ]),
    stage_manager: resolveListField(source, "stage_manager", [
      "manajer_panggung",
    ]),
    kerabat_produksi: resolveListField(
      source,
      PRODUCTION_CREW_ROLE.key,
      PRODUCTION_CREW_ROLE.legacyKeys
    ),
    other,
  };
}

/**
 * Menserialisasi struktur kredit ke objek JSONB yang bersih untuk disimpan ke database.
 */
export function serializeProductionCredits(
  credits: StructuredProductionCredits
): Record<string, string | string[]> {
  const result: Record<string, string | string[]> = {};

  for (const role of MAIN_CREDIT_ROLES) {
    const val = credits[role.key].trim();
    if (val) {
      result[role.key] = val;
    }
  }

  for (const role of PERFORMANCE_TEAM_ROLES) {
    const list = dedupeCaseInsensitive(credits[role.key]);
    if (list.length > 0) {
      result[role.key] = list;
    }
  }

  for (const role of PRODUCTION_LEAD_ROLES) {
    const leadList = dedupeCaseInsensitive(credits[role.key]);
    if (leadList.length > 0) {
      result[role.key] = leadList;
    }
  }

  const crewList = dedupeCaseInsensitive(credits.kerabat_produksi);
  if (crewList.length > 0) {
    result[PRODUCTION_CREW_ROLE.key] = crewList;
  }

  for (const entry of credits.other) {
    const cleanKey = entry.key.trim();
    if (!cleanKey || KNOWN_CREDIT_KEYS.has(cleanKey)) continue;
    const values = dedupeCaseInsensitive(entry.values);
    if (values.length === 1) {
      result[cleanKey] = values[0];
    } else if (values.length > 1) {
      result[cleanKey] = values;
    }
  }

  return result;
}

export function hasMainCredits(credits: StructuredProductionCredits): boolean {
  return MAIN_CREDIT_ROLES.some((role) => credits[role.key].trim().length > 0);
}

export function hasPerformanceTeamCredits(
  credits: StructuredProductionCredits
): boolean {
  return PERFORMANCE_TEAM_ROLES.some((role) => credits[role.key].length > 0);
}

export function hasProductionCrewCredits(
  credits: StructuredProductionCredits
): boolean {
  return (
    PRODUCTION_LEAD_ROLES.some((role) => credits[role.key].length > 0) ||
    credits.kerabat_produksi.length > 0
  );
}

export function hasAnyProductionCredits(
  credits: StructuredProductionCredits
): boolean {
  return (
    hasMainCredits(credits) ||
    hasPerformanceTeamCredits(credits) ||
    hasProductionCrewCredits(credits) ||
    credits.other.length > 0
  );
}

export function countProductionCredits(
  raw: Record<string, string | string[]> | null | undefined
): number {
  const parsed = parseProductionCredits(raw);
  let count = 0;

  for (const role of MAIN_CREDIT_ROLES) {
    if (parsed[role.key].trim()) count += 1;
  }
  for (const role of PERFORMANCE_TEAM_ROLES) {
    count += parsed[role.key].length;
  }
  for (const role of PRODUCTION_LEAD_ROLES) {
    count += parsed[role.key].length;
  }
  count += parsed.kerabat_produksi.length;
  for (const entry of parsed.other) {
    count += entry.values.length;
  }

  return count;
}

export function getCreditsSearchText(
  raw: Record<string, string | string[]> | null | undefined
): string {
  const parsed = parseProductionCredits(raw);
  const parts: string[] = [
    parsed.sutradara,
    parsed.asisten_sutradara,
    parsed.penulis_naskah,
    ...parsed.aktor,
    ...parsed.artistik,
    ...parsed.lighting,
    ...parsed.musik,
    ...parsed.makeup_kostum,
    ...parsed.pimpinan_produksi,
    ...parsed.stage_manager,
    ...parsed.kerabat_produksi,
    ...parsed.other.flatMap((entry) => entry.values),
  ];

  return parts.filter(Boolean).join(" ").toLowerCase();
}

export interface ExtractedPosterProductionData {
  title: string | null;
  year: number | null;
  sutradara: string;
  asisten_sutradara: string;
  penulis_naskah: string;
  aktor: string[];
  artistik: string[];
  lighting: string[];
  musik: string[];
  makeup_kostum: string[];
  pimpinan_produksi: string[];
  stage_manager: string[];
  kerabat_produksi: string[];
}

/**
 * Menggabungkan hasil pembacaan poster ke form Detail Pementasan tanpa menimpa
 * isian yang sudah ada; daftar nama per divisi digabung unik (case-insensitive).
 */
export function mergeExtractedProductionCredits(
  current: StructuredProductionCredits,
  extracted: ExtractedPosterProductionData
): { next: StructuredProductionCredits; addedCount: number } {
  let addedCount = 0;

  const mergeSingle = (existing: string, incoming: string): string => {
    if (existing.trim()) return existing;
    const cleanIncoming = incoming.trim();
    if (!cleanIncoming) return existing;
    addedCount += 1;
    return cleanIncoming;
  };

  const mergeList = (existing: string[], incoming: string[]): string[] => {
    const cleanExisting = dedupeCaseInsensitive(existing);
    const seen = new Set(cleanExisting.map((item) => item.toLowerCase()));
    const nextList = [...cleanExisting];

    for (const candidate of dedupeCaseInsensitive(incoming)) {
      const lowered = candidate.toLowerCase();
      if (!seen.has(lowered)) {
        seen.add(lowered);
        nextList.push(candidate);
        addedCount += 1;
      }
    }
    return nextList;
  };

  const next: StructuredProductionCredits = {
    sutradara: mergeSingle(current.sutradara, extracted.sutradara),
    asisten_sutradara: mergeSingle(
      current.asisten_sutradara,
      extracted.asisten_sutradara
    ),
    penulis_naskah: mergeSingle(
      current.penulis_naskah,
      extracted.penulis_naskah
    ),
    aktor: mergeList(current.aktor, extracted.aktor),
    artistik: mergeList(current.artistik, extracted.artistik),
    lighting: mergeList(current.lighting, extracted.lighting),
    musik: mergeList(current.musik, extracted.musik),
    makeup_kostum: mergeList(current.makeup_kostum, extracted.makeup_kostum),
    pimpinan_produksi: mergeList(
      current.pimpinan_produksi,
      extracted.pimpinan_produksi
    ),
    stage_manager: mergeList(current.stage_manager, extracted.stage_manager),
    kerabat_produksi: mergeList(
      current.kerabat_produksi,
      extracted.kerabat_produksi
    ),
    other: current.other,
  };

  return { next, addedCount };
}
