import * as z from "zod";
import type { ExtractedPosterProductionData } from "@/lib/utils/production-credits";

const DEFAULT_MODEL_CHAIN = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-3-flash-preview",
  "gemini-3.8-flash",
] as const;

const extractedSchema = z.object({
  title: z
    .string()
    .trim()
    .max(160)
    .nullable()
    .optional()
    .transform((v) => (v ? v : null)),
  year: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((val) => {
      if (val === null || val === undefined || val === "") return null;
      const num = typeof val === "number" ? val : Number(val);
      if (!Number.isInteger(num) || num < 1990 || num > 2100) return null;
      return num;
    }),
  sutradara: z
    .string()
    .trim()
    .max(200)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  asisten_sutradara: z
    .string()
    .trim()
    .max(200)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  penulis_naskah: z
    .string()
    .trim()
    .max(200)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  aktor: z.array(z.string().trim().min(1).max(120)).max(150).default([]),
  artistik: z.array(z.string().trim().min(1).max(120)).max(150).default([]),
  lighting: z.array(z.string().trim().min(1).max(120)).max(150).default([]),
  musik: z.array(z.string().trim().min(1).max(120)).max(150).default([]),
  makeup_kostum: z
    .array(z.string().trim().min(1).max(120))
    .max(150)
    .default([]),
  pimpinan_produksi: z
    .array(z.string().trim().min(1).max(120))
    .max(150)
    .default([]),
  stage_manager: z
    .array(z.string().trim().min(1).max(120))
    .max(150)
    .default([]),
  kerabat_produksi: z
    .array(z.string().trim().min(1).max(120))
    .max(150)
    .default([]),
});

const EXTRACTION_PROMPT = `Baca seluruh teks yang terlihat pada poster/pamflet pementasan teater ini, lalu ekstrak menjadi JSON terstruktur sesuai skema.

Aturan ketat:
1. Hanya tulis nama atau teks yang benar-benar terbaca pada poster. JANGAN mengarang, menebak, atau menambahkan nama yang tidak ada di gambar. Jika suatu bagian tidak tercantum, kembalikan string kosong ("") atau array kosong ([]).
2. Jika nama panggilan/tahap ditulis (misal di poster tertera "Andi (Bento)" atau hanya nama lengkap), tuliskan persis seperti terbaca di poster tanpa gelar berlebih kecuali memang tertulis.
3. Pemetaan divisi teater Indonesia:
   - title: Judul utama lakon/pementasan jika terbaca jelas (jika ragu, null).
   - year: Tahun pementasan 4 digit (1990-2100) jika terlihat pada tanggal/header poster (jika tidak terlihat jelas, null).
   - sutradara: Nama Sutradara / Penyutradaraan (jika lebih dari satu, pisahkan dengan koma).
   - asisten_sutradara: Nama Asisten Sutradara / Astrada.
   - penulis_naskah: Nama Penulis Naskah / Pengarang / Karya (bila ada kata "Karya ...", ambil nama pengarangnya).
   - aktor: Semua nama Pemeran / Pemain / Aktor / Aktris / Cast / Pelaku panggung.
   - artistik: Tim Artistik / Kerabat Artistik / Penata Artistik / Set & Properti / Panggung / Dekorasi.
   - lighting: Penata Cahaya / Penata Lampu / Lighting / Tata Cahaya.
   - musik: Penata Musik / Pemusik / Ilustrasi Musik / Sound / Tata Suara / Penata Bunyi.
   - makeup_kostum: Tata Rias / Make Up / Makeup / Penata Rias / Busana / Kostum / Wardrobe.
   - pimpinan_produksi: Nama Pimpinan Produksi / Pimprod.
   - stage_manager: Nama Stage Manager / Manajer Panggung.
   - kerabat_produksi: Kerabat Produksi / Sekretaris / Bendahara / Koordinator / Humas / Publikasi / Dokumentasi / Desain / Ticketing / Konsumsi / Logistik / Perlengkapan / Keamanan / Kru Produksi / Panitia lainnya (di luar Pimpinan Produksi dan Stage Manager).`;

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING", nullable: true },
    year: { type: "INTEGER", nullable: true },
    sutradara: { type: "STRING" },
    asisten_sutradara: { type: "STRING" },
    penulis_naskah: { type: "STRING" },
    aktor: { type: "ARRAY", items: { type: "STRING" } },
    artistik: { type: "ARRAY", items: { type: "STRING" } },
    lighting: { type: "ARRAY", items: { type: "STRING" } },
    musik: { type: "ARRAY", items: { type: "STRING" } },
    makeup_kostum: { type: "ARRAY", items: { type: "STRING" } },
    pimpinan_produksi: { type: "ARRAY", items: { type: "STRING" } },
    stage_manager: { type: "ARRAY", items: { type: "STRING" } },
    kerabat_produksi: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: [
    "title",
    "year",
    "sutradara",
    "asisten_sutradara",
    "penulis_naskah",
    "aktor",
    "artistik",
    "lighting",
    "musik",
    "makeup_kostum",
    "pimpinan_produksi",
    "stage_manager",
    "kerabat_produksi",
  ],
};

function getModelChain(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  const list = configured
    ? [configured, ...DEFAULT_MODEL_CHAIN]
    : [...DEFAULT_MODEL_CHAIN];
  return Array.from(new Set(list.filter(Boolean)));
}

export type PosterExtractionResult =
  | { ok: true; configured: true; data: ExtractedPosterProductionData }
  | { ok: false; configured: false; error: string }
  | { ok: false; configured: true; error: string };

/**
 * Mengekstrak judul, tahun, dan kredit tim pementasan/keproduksian dari gambar poster
 * menggunakan Gemini Vision REST API (Free Tier).
 */
export async function extractProductionFromPosterImage(params: {
  bytes: Uint8Array;
  mimeType: string;
}): Promise<PosterExtractionResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      configured: false,
      error: "GEMINI_API_KEY belum diatur di environment server.",
    };
  }

  const base64Data = Buffer.from(params.bytes).toString("base64");
  const models = getModelChain();
  let lastError = "Gagal membaca teks dari poster.";

  for (const model of models) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(25_000),
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  inline_data: {
                    mime_type: params.mimeType,
                    data: base64Data,
                  },
                },
                { text: EXTRACTION_PROMPT },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
            responseSchema: RESPONSE_SCHEMA,
          },
        }),
      });

      if (!response.ok) {
        let detail = "";
        try {
          const errText = await response.text();
          if (errText) {
            try {
              const errJson = JSON.parse(errText) as {
                error?: { message?: string };
              };
              detail = errJson.error?.message?.trim() ?? errText.slice(0, 200);
            } catch {
              detail = errText.slice(0, 200);
            }
          }
        } catch {
          // Abaikan bila gagal membaca isi error
        }
        console.error("[extract-poster]", model, response.status, detail);

        if (response.status === 401 || response.status === 403) {
          return {
            ok: false,
            configured: true,
            error: "GEMINI_API_KEY tidak valid atau tidak memiliki izin.",
          };
        }
        lastError = detail
          ? `Layanan pembacaan poster merespons HTTP ${response.status}: ${detail}`
          : `Layanan pembacaan poster merespons HTTP ${response.status}.`;
        if (
          response.status === 404 ||
          response.status === 429 ||
          response.status >= 500
        ) {
          continue;
        }
        return { ok: false, configured: true, error: lastError };
      }

      const payload = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const rawText = payload.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("")
        .trim();

      if (!rawText) {
        lastError = "Tidak ada teks terstruktur yang dikembalikan dari poster.";
        continue;
      }

      const jsonParsed = JSON.parse(rawText) as unknown;
      const validated = extractedSchema.safeParse(jsonParsed);
      if (!validated.success) {
        lastError = "Format hasil ekstraksi poster tidak sesuai.";
        continue;
      }

      return {
        ok: true,
        configured: true,
        data: validated.data,
      };
    } catch (err) {
      lastError =
        err instanceof Error
          ? err.message
          : "Gagal menghubungi layanan pembacaan teks poster.";
    }
  }

  return {
    ok: false,
    configured: true,
    error: lastError,
  };
}
