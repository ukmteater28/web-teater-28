import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import * as z from "zod";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { PUBLIC_CACHE_TAGS } from "@/lib/queries/public";
import { createAdminClient } from "@/lib/supabase/admin";
import { achievementUpdateSchema } from "@/lib/validations/admin";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  if (!z.uuid().safeParse(id).success) {
    return NextResponse.json(
      { ok: false, error: "ID prestasi tidak valid." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format permintaan JSON tidak valid." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = achievementUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Data pembaruan prestasi tidak valid.",
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("achievements")
    .update(parsed.data)
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      {
        ok: false,
        error: `Gagal memperbarui prestasi: ${error.message}`,
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }

  if (!data) {
    return NextResponse.json(
      { ok: false, error: "Prestasi tidak ditemukan." },
      { status: 404, headers: NO_STORE_HEADERS }
    );
  }

  revalidateTag(PUBLIC_CACHE_TAGS.achievements, "max");

  return NextResponse.json(
    { ok: true, achievement: data },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  if (!z.uuid().safeParse(id).success) {
    return NextResponse.json(
      { ok: false, error: "ID prestasi tidak valid." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const admin = createAdminClient();
  const { error } = await admin.from("achievements").delete().eq("id", id);

  if (error) {
    return NextResponse.json(
      { ok: false, error: `Gagal menghapus prestasi: ${error.message}` },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }

  revalidateTag(PUBLIC_CACHE_TAGS.achievements, "max");

  return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE_HEADERS });
}
