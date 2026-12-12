import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import * as z from "zod";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { PUBLIC_CACHE_TAGS } from "@/lib/queries/public";
import { createAdminClient } from "@/lib/supabase/admin";
import { galleryPhotoCreateBodySchema } from "@/lib/validations/admin";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

export async function POST(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format permintaan JSON tidak valid." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = galleryPhotoCreateBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Data foto galeri tidak valid.",
        fieldErrors: z.flattenError(parsed.error).fieldErrors,
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const items = "items" in parsed.data ? parsed.data.items : [parsed.data];
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("gallery_photos")
    .insert(items)
    .select("*");

  if (error || !data) {
    return NextResponse.json(
      {
        ok: false,
        error: `Gagal menyimpan foto galeri: ${error?.message ?? "Unknown"}`,
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }

  revalidateTag(PUBLIC_CACHE_TAGS.gallery, "max");

  return NextResponse.json(
    { ok: true, photos: data },
    { status: 201, headers: NO_STORE_HEADERS }
  );
}
