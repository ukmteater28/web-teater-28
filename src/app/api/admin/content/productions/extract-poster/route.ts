import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import * as z from "zod";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { extractProductionFromPosterImage } from "@/lib/services/poster-extract";
import { MAX_HIGH_RES_ASSET_BYTES } from "@/lib/validations/admin";
import {
  ALLOWED_PAYMENT_PROOF_MIME_TYPES,
  detectImageTypeFromMagicBytes,
  type AllowedPaymentProofMime,
} from "@/lib/validations/ticketing";

export const maxDuration = 60;

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

const MAX_UPLOAD_EXTRACT_BYTES = 4 * 1024 * 1024; // 4 MB untuk payload multipart ke serverless

const urlRequestSchema = z.object({
  imageUrl: z.string().trim().min(1, "URL poster wajib diisi.").max(1000),
});

function resolveAllowedSupabasePublicUrl(rawUrl: string): URL | null {
  const supabaseEnv = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!supabaseEnv) return null;

  try {
    const allowedOrigin = new URL(supabaseEnv);
    const target = new URL(rawUrl);
    if (target.origin !== allowedOrigin.origin) return null;
    if (!target.pathname.startsWith("/storage/v1/object/public/")) {
      return null;
    }
    return target;
  } catch {
    return null;
  }
}

async function loadLocalPublicImage(
  relativeUrl: string
): Promise<{ ok: true; bytes: Uint8Array } | { ok: false; error: string }> {
  if (
    !relativeUrl.startsWith("/images/") ||
    relativeUrl.includes("..") ||
    relativeUrl.includes("\\")
  ) {
    return { ok: false, error: "Path poster lokal tidak diizinkan." };
  }

  const publicImagesDir = path.resolve(process.cwd(), "public", "images");
  const cleanRel = relativeUrl.replace(/^\/images\//, "");
  const resolved = path.resolve(publicImagesDir, cleanRel);

  if (!resolved.startsWith(publicImagesDir + path.sep)) {
    return { ok: false, error: "Path poster lokal tidak valid." };
  }

  try {
    const buf = await fs.readFile(resolved);
    if (buf.byteLength === 0 || buf.byteLength > MAX_HIGH_RES_ASSET_BYTES) {
      return { ok: false, error: "Ukuran poster lokal tidak valid." };
    }
    return { ok: true, bytes: new Uint8Array(buf) };
  } catch {
    return { ok: false, error: "Berkas poster lokal tidak ditemukan." };
  }
}

export async function POST(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const contentType = request.headers.get("content-type") ?? "";
  let imageBytes: Uint8Array | null = null;
  let mimeType: string | null = null;

  if (contentType.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          error: "Format unggahan harus multipart/form-data.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const rawFile = formData.get("file");
    if (!(rawFile instanceof File) || rawFile.size <= 0) {
      return NextResponse.json(
        { ok: false, configured: true, error: "Berkas poster tidak valid." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (rawFile.size > MAX_UPLOAD_EXTRACT_BYTES) {
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          error: "Salinan poster untuk pembacaan teks melebihi batas 4 MB.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (
      !ALLOWED_PAYMENT_PROOF_MIME_TYPES.includes(
        rawFile.type as AllowedPaymentProofMime
      )
    ) {
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          error: "Format poster harus JPG, PNG, atau WEBP.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const bytes = new Uint8Array(await rawFile.arrayBuffer());
    const detected = detectImageTypeFromMagicBytes(bytes);
    if (!detected) {
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          error: "Isi berkas bukan gambar JPG, PNG, atau WEBP yang valid.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    imageBytes = bytes;
    mimeType = detected.mime;
  } else {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          error: "Format permintaan JSON tidak valid.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const parsed = urlRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          error:
            parsed.error.issues[0]?.message ?? "URL poster tidak valid.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { imageUrl } = parsed.data;

    if (imageUrl.startsWith("/")) {
      const localResult = await loadLocalPublicImage(imageUrl);
      if (!localResult.ok) {
        return NextResponse.json(
          { ok: false, configured: true, error: localResult.error },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }
      const detected = detectImageTypeFromMagicBytes(localResult.bytes);
      if (!detected) {
        return NextResponse.json(
          {
            ok: false,
            configured: true,
            error: "Poster lokal bukan gambar JPG/PNG/WEBP yang valid.",
          },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }
      imageBytes = localResult.bytes;
      mimeType = detected.mime;
    } else {
      const safeUrl = resolveAllowedSupabasePublicUrl(imageUrl);
      if (!safeUrl) {
        return NextResponse.json(
          {
            ok: false,
            configured: true,
            error: "Sumber URL poster tidak diizinkan untuk pembacaan otomatis.",
          },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      try {
        const res = await fetch(safeUrl.toString(), {
          signal: AbortSignal.timeout(15_000),
        });
        if (!res.ok) {
          return NextResponse.json(
            {
              ok: false,
              configured: true,
              error: `Gagal mengunduh poster tersimpan (HTTP ${res.status}).`,
            },
            { status: 502, headers: NO_STORE_HEADERS }
          );
        }

        const contentLen = Number(res.headers.get("content-length") ?? "0");
        if (contentLen > MAX_HIGH_RES_ASSET_BYTES) {
          return NextResponse.json(
            {
              ok: false,
              configured: true,
              error: "Ukuran poster tersimpan melebihi 20 MB.",
            },
            { status: 400, headers: NO_STORE_HEADERS }
          );
        }

        const bytes = new Uint8Array(await res.arrayBuffer());
        if (bytes.byteLength === 0 || bytes.byteLength > MAX_HIGH_RES_ASSET_BYTES) {
          return NextResponse.json(
            {
              ok: false,
              configured: true,
              error: "Ukuran poster tersimpan tidak valid.",
            },
            { status: 400, headers: NO_STORE_HEADERS }
          );
        }

        const detected = detectImageTypeFromMagicBytes(bytes);
        if (!detected) {
          return NextResponse.json(
            {
              ok: false,
              configured: true,
              error: "Poster tersimpan bukan gambar JPG, PNG, atau WEBP.",
            },
            { status: 400, headers: NO_STORE_HEADERS }
          );
        }

        imageBytes = bytes;
        mimeType = detected.mime;
      } catch {
        return NextResponse.json(
          {
            ok: false,
            configured: true,
            error: "Waktu habis saat mengunduh poster tersimpan.",
          },
          { status: 502, headers: NO_STORE_HEADERS }
        );
      }
    }
  }

  const result = await extractProductionFromPosterImage({
    bytes: imageBytes,
    mimeType,
  });

  if (!result.configured) {
    return NextResponse.json(
      { ok: false, configured: false, error: result.error },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  }

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, configured: true, error: result.error },
      { status: 502, headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json(
    { ok: true, data: result.data },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
