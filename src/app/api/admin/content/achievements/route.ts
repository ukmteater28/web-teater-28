import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import * as z from "zod";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { PUBLIC_CACHE_TAGS } from "@/lib/queries/public";
import { createAdminClient } from "@/lib/supabase/admin";
import { achievementCreateSchema } from "@/lib/validations/admin";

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

  const parsed = achievementCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Data prestasi tidak valid.",
        fieldErrors: z.flattenError(parsed.error).fieldErrors,
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("achievements")
    .insert(parsed.data)
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      {
        ok: false,
        error: `Gagal menyimpan prestasi: ${error?.message ?? "Unknown"}`,
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }

  revalidateTag(PUBLIC_CACHE_TAGS.achievements, "max");

  return NextResponse.json(
    { ok: true, achievement: data },
    { status: 201, headers: NO_STORE_HEADERS }
  );
}
