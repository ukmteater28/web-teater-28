"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ACHIEVEMENT_LEVELS,
  ACHIEVEMENT_LEVEL_LABELS,
  groupAchievementsByYear,
} from "@/lib/utils/achievements";
import type { PublicAssetFolder } from "@/lib/validations/admin";
import type { Achievement, AchievementLevel } from "@/types/database";

interface AchievementsAdminSectionProps {
  achievements: Achievement[];
  uploadImage: (
    file: File,
    folder?: PublicAssetFolder
  ) => Promise<string | null>;
  isUploading: boolean;
  onFeedback: (
    feedback: { type: "error" | "success"; message: string } | null
  ) => void;
}

export function AchievementsAdminSection({
  achievements,
  uploadImage,
  isUploading,
  onFeedback,
}: AchievementsAdminSectionProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState<"all" | AchievementLevel>(
    "all"
  );

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [eventName, setEventName] = useState("");
  const [year, setYear] = useState(() => String(new Date().getFullYear()));
  const [level, setLevel] = useState<AchievementLevel>("nasional");
  const [photoUrl, setPhotoUrl] = useState("");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [isSaving, setIsSaving] = useState(false);

  const levelCounts = useMemo(() => {
    const counts: Record<AchievementLevel, number> = {
      internasional: 0,
      nasional: 0,
      provinsi: 0,
      kota: 0,
      kampus: 0,
    };
    for (const item of achievements) {
      if (item.level in counts) {
        counts[item.level] += 1;
      }
    }
    return counts;
  }, [achievements]);

  const groupedFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = achievements.filter((item) => {
      if (levelFilter !== "all" && item.level !== levelFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.event_name.toLowerCase().includes(q) ||
        String(item.year).includes(q) ||
        ACHIEVEMENT_LEVEL_LABELS[item.level].toLowerCase().includes(q)
      );
    });
    return groupAchievementsByYear(filtered);
  }, [achievements, levelFilter, searchQuery]);

  const openCreateForm = () => {
    setEditingId(null);
    setTitle("");
    setEventName("");
    setYear(String(new Date().getFullYear()));
    setLevel("nasional");
    setPhotoUrl("");
    setDisplayOrder("0");
    setShowForm(true);
    onFeedback(null);
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const loadForEdit = (item: Achievement) => {
    setEditingId(item.id);
    setTitle(item.title);
    setEventName(item.event_name);
    setYear(String(item.year));
    setLevel(item.level);
    setPhotoUrl(item.photo_url ?? "");
    setDisplayOrder(String(item.display_order));
    setShowForm(true);
    onFeedback(null);
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    onFeedback(null);

    try {
      const isEdit = Boolean(editingId);
      const res = await fetch(
        isEdit
          ? `/api/admin/content/achievements/${editingId}`
          : "/api/admin/content/achievements",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: title.trim(),
            event_name: eventName.trim(),
            year: Number(year),
            level,
            photo_url: photoUrl || null,
            display_order: Number(displayOrder) || 0,
          }),
        }
      );

      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        onFeedback({
          type: "error",
          message: json.error ?? "Gagal menyimpan data prestasi.",
        });
      } else {
        onFeedback({
          type: "success",
          message: isEdit
            ? `Prestasi "${title.trim()}" berhasil diperbarui.`
            : `Prestasi "${title.trim()}" (${year}) berhasil ditambahkan ke halaman /prestasi.`,
        });
        setShowForm(false);
        setEditingId(null);
        router.refresh();
      }
    } catch {
      onFeedback({
        type: "error",
        message: "Koneksi terputus saat menyimpan data prestasi.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (item: Achievement) => {
    if (
      !window.confirm(
        `Hapus prestasi "${item.title}" (${item.year}) dari daftar?`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/content/achievements/${item.id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        onFeedback({
          type: "error",
          message: json.error ?? "Gagal menghapus prestasi.",
        });
      } else {
        onFeedback({
          type: "success",
          message: `Prestasi "${item.title}" dihapus.`,
        });
        router.refresh();
      }
    } catch {
      onFeedback({
        type: "error",
        message: "Koneksi terputus saat menghapus prestasi.",
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Baris Cari & Tambah Prestasi */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari judul prestasi, nama ajang, atau tahun..."
          className="w-full sm:max-w-sm min-h-[44px] px-3.5 bg-elevated border border-border-subtle focus:border-border-strong text-sm text-text-primary placeholder:text-text-muted"
        />
        <button
          type="button"
          onClick={() => (showForm ? setShowForm(false) : openCreateForm())}
          className={showForm ? "btn-editorial" : "btn-primary-action"}
        >
          {showForm ? "Tutup Form" : "+ Tambah Prestasi"}
        </button>
      </div>

      {/* Filter Pil Tingkat */}
      <div
        role="group"
        aria-label="Saring prestasi berdasarkan tingkat"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          onClick={() => setLevelFilter("all")}
          className={`min-h-[38px] px-3.5 border text-xs font-medium transition-colors ${
            levelFilter === "all"
              ? "border-accent-gold bg-elevated text-accent-gold"
              : "border-border-subtle bg-surface-alt text-text-secondary hover:text-text-primary"
          }`}
        >
          Semua Tingkat (
          <span className="numeric-tabular">{achievements.length}</span>)
        </button>
        {ACHIEVEMENT_LEVELS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setLevelFilter(opt.value)}
            className={`min-h-[38px] px-3.5 border text-xs font-medium transition-colors ${
              levelFilter === opt.value
                ? "border-accent-gold bg-elevated text-accent-gold"
                : "border-border-subtle bg-surface-alt text-text-secondary hover:text-text-primary"
            }`}
          >
            {opt.label} (
            <span className="numeric-tabular">{levelCounts[opt.value]}</span>)
          </button>
        ))}
      </div>

      {/* Form Tambah / Sunting Prestasi */}
      {showForm ? (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="border border-accent-gold/60 bg-surface-alt p-5 sm:p-6 space-y-5 scroll-mt-24"
        >
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <h3 className="font-display text-2xl text-text-primary">
              {editingId ? "Sunting Prestasi" : "Tambah Prestasi Baru"}
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="min-h-[36px] px-3 border border-border-subtle text-xs uppercase tracking-[0.08em] text-text-secondary hover:text-accent-red"
            >
              Batal
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="achievement-title"
                className="block text-xs uppercase tracking-[0.08em] text-text-secondary"
              >
                Judul Prestasi / Juara *
              </label>
              <input
                id="achievement-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Juara 1 Monolog Terbaik"
                className="w-full min-h-[44px] px-3 bg-elevated border border-border-subtle focus:border-border-strong text-sm text-text-primary placeholder:text-text-muted"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="achievement-event-name"
                className="block text-xs uppercase tracking-[0.08em] text-text-secondary"
              >
                Nama Ajang / Festival *
              </label>
              <input
                id="achievement-event-name"
                type="text"
                required
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder="Contoh: Festival Monolog Mahasiswa Nasional"
                className="w-full min-h-[44px] px-3 bg-elevated border border-border-subtle focus:border-border-strong text-sm text-text-primary placeholder:text-text-muted"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="achievement-year"
                className="block text-xs uppercase tracking-[0.08em] text-text-secondary"
              >
                Tahun *
              </label>
              <input
                id="achievement-year"
                type="number"
                min={1990}
                max={2100}
                required
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="numeric-tabular w-full min-h-[44px] px-3 bg-elevated border border-border-subtle focus:border-border-strong text-sm text-text-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="achievement-level"
                className="block text-xs uppercase tracking-[0.08em] text-text-secondary"
              >
                Tingkat *
              </label>
              <select
                id="achievement-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as AchievementLevel)}
                className="w-full min-h-[44px] px-3 bg-elevated border border-border-subtle focus:border-border-strong text-sm text-text-primary"
              >
                {ACHIEVEMENT_LEVELS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="achievement-order"
                className="block text-xs uppercase tracking-[0.08em] text-text-secondary"
              >
                Urutan dalam Tahun
              </label>
              <input
                id="achievement-order"
                type="number"
                min={0}
                max={9999}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
                className="numeric-tabular w-full max-w-xs min-h-[44px] px-3 bg-elevated border border-border-subtle focus:border-border-strong text-sm text-text-primary"
              />
              <p className="text-[11px] text-text-muted">
                Angka lebih kecil tampil lebih atas pada tahun yang sama.
              </p>
            </div>

            <div className="space-y-2 md:col-span-2">
              <label
                htmlFor="achievement-photo"
                className="block text-xs uppercase tracking-[0.08em] text-text-secondary"
              >
                Foto Prestasi / Piala / Piagam (Opsional)
              </label>
              <div className="flex flex-wrap items-center gap-4">
                {photoUrl ? (
                  <div className="relative w-24 aspect-[4/3] bg-elevated border border-border-subtle shrink-0 overflow-hidden">
                    <Image
                      src={photoUrl}
                      alt="Pratinjau foto prestasi"
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  </div>
                ) : null}
                <input
                  id="achievement-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={isUploading}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const url = await uploadImage(file, "content");
                    if (url) setPhotoUrl(url);
                  }}
                  className="block flex-1 min-w-[220px] text-xs text-text-secondary file:mr-3 file:min-h-[40px] file:px-3 file:border file:border-border-subtle file:bg-elevated file:text-xs file:text-text-primary cursor-pointer"
                />
                {photoUrl ? (
                  <button
                    type="button"
                    onClick={() => setPhotoUrl("")}
                    className="min-h-[40px] px-3 border border-border-subtle text-xs uppercase tracking-[0.08em] text-status-error hover:border-status-error"
                  >
                    Hapus Foto
                  </button>
                ) : null}
              </div>
              <p className="text-[11px] text-text-muted">
                Opsional. Foto di atas 5 MB otomatis dikompres sebelum diunggah.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={isSaving || isUploading}
              className="btn-primary-action"
            >
              {isSaving
                ? "Menyimpan..."
                : editingId
                  ? "Simpan Perubahan"
                  : "Simpan Prestasi"}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="btn-editorial"
            >
              Batal
            </button>
          </div>
        </form>
      ) : null}

      {/* Daftar Timeline Prestasi per Tahun */}
      {groupedFiltered.length === 0 ? (
        <div className="border border-border-subtle bg-surface-alt p-8 text-center space-y-2">
          <p className="font-display text-2xl text-text-primary">
            {achievements.length === 0
              ? "Belum ada catatan prestasi"
              : "Tidak ada prestasi yang cocok"}
          </p>
          <p className="text-xs sm:text-sm text-text-secondary max-w-md mx-auto leading-[1.6]">
            {achievements.length === 0
              ? "Gunakan tombol + Tambah Prestasi untuk mulai mengisi linimasa prestasi UKM Teater 28 pada halaman publik /prestasi."
              : "Ubah kata kunci pencarian atau pilih filter tingkat lain."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedFiltered.map((group) => (
            <section
              key={group.year}
              className="border border-border-subtle bg-surface-alt"
            >
              <div className="px-4 py-3 border-b border-border-subtle bg-elevated/40 flex items-center justify-between gap-3">
                <h3 className="font-display numeric-tabular font-medium text-xl text-accent-gold">
                  {group.year}
                </h3>
                <span className="numeric-tabular text-xs text-text-muted">
                  {group.items.length} prestasi
                </span>
              </div>

              <div className="divide-y divide-border-subtle">
                {group.items.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-elevated/30 transition-colors"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      {item.photo_url ? (
                        <div className="relative w-16 aspect-[4/3] bg-elevated border border-border-subtle shrink-0 overflow-hidden">
                          <Image
                            src={item.photo_url}
                            alt={`Dokumentasi ${item.title}`}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        </div>
                      ) : null}
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.12em]">
                          <span
                            className={
                              item.level === "internasional" ||
                              item.level === "nasional"
                                ? "text-accent-gold font-medium"
                                : "text-text-muted font-medium"
                            }
                          >
                            {ACHIEVEMENT_LEVEL_LABELS[item.level]}
                          </span>
                          {item.display_order > 0 ? (
                            <span className="numeric-tabular text-text-muted">
                              · Urutan {item.display_order}
                            </span>
                          ) : null}
                        </div>
                        <p className="font-display text-xl text-text-primary leading-[1.2]">
                          {item.title}
                        </p>
                        <p className="text-xs sm:text-sm text-text-secondary leading-[1.5]">
                          {item.event_name}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => loadForEdit(item)}
                        className="min-h-[38px] px-3 border border-border-strong text-xs uppercase tracking-[0.08em] text-text-primary hover:border-accent-red hover:text-accent-red"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="min-h-[38px] px-3 border border-border-subtle text-xs uppercase tracking-[0.08em] text-status-error hover:border-status-error"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
