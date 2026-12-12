"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { PublicAssetFolder } from "@/lib/validations/admin";
import type { GalleryPhoto } from "@/types/database";

interface GalleryAdminSectionProps {
  photos: GalleryPhoto[];
  uploadImage: (
    file: File,
    folder?: PublicAssetFolder
  ) => Promise<string | null>;
  isUploading: boolean;
  onFeedback: (
    feedback: { type: "error" | "success"; message: string } | null
  ) => void;
}

const MAX_BATCH_UPLOAD_FILES = 30;

async function readImageDimensions(
  file: File
): Promise<{ width: number | null; height: number | null }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      const result = {
        width: bitmap.width > 0 ? bitmap.width : null,
        height: bitmap.height > 0 ? bitmap.height : null,
      };
      bitmap.close();
      return result;
    } catch {
      // Fallback ke HTMLImageElement bila createImageBitmap gagal
    }
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      const width = img.naturalWidth || img.width || null;
      const height = img.naturalHeight || img.height || null;
      URL.revokeObjectURL(objectUrl);
      resolve({ width, height });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ width: null, height: null });
    };
    img.src = objectUrl;
  });
}

export function GalleryAdminSection({
  photos,
  uploadImage,
  isUploading,
  onFeedback,
}: GalleryAdminSectionProps) {
  const router = useRouter();
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [captionDraft, setCaptionDraft] = useState("");
  const [isSavingCaption, setIsSavingCaption] = useState(false);

  const isBusy = isUploading || Boolean(uploadProgress);

  const handleBulkUpload = async (filesList: FileList | null) => {
    if (!filesList || filesList.length === 0) return;

    const selected = Array.from(filesList).slice(0, MAX_BATCH_UPLOAD_FILES);
    if (filesList.length > MAX_BATCH_UPLOAD_FILES) {
      onFeedback({
        type: "error",
        message: `Maksimal ${MAX_BATCH_UPLOAD_FILES} foto per unggahan. Hanya ${MAX_BATCH_UPLOAD_FILES} file pertama yang diproses.`,
      });
    } else {
      onFeedback(null);
    }

    const uploadedItems: Array<{
      image_url: string;
      caption: string;
      width: number | null;
      height: number | null;
      display_order: number;
    }> = [];

    try {
      for (let i = 0; i < selected.length; i++) {
        const file = selected[i];
        setUploadProgress(`Mengunggah foto ${i + 1} dari ${selected.length}...`);

        const [dims, url] = await Promise.all([
          readImageDimensions(file),
          uploadImage(file, "content"),
        ]);

        if (url) {
          uploadedItems.push({
            image_url: url,
            caption: "",
            width: dims.width,
            height: dims.height,
            display_order: 0,
          });
        }
      }

      if (uploadedItems.length === 0) {
        return;
      }

      setUploadProgress("Menyimpan foto ke galeri...");
      const res = await fetch("/api/admin/content/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: uploadedItems }),
      });

      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
      };

      if (!res.ok || !json.ok) {
        onFeedback({
          type: "error",
          message: json.error ?? "Gagal menyimpan foto ke galeri.",
        });
      } else {
        onFeedback({
          type: "success",
          message: `${uploadedItems.length} foto berhasil ditambahkan ke halaman /galeri.`,
        });
        router.refresh();
      }
    } catch {
      onFeedback({
        type: "error",
        message: "Koneksi terputus saat mengunggah foto galeri.",
      });
    } finally {
      setUploadProgress(null);
    }
  };

  const startEditCaption = (photo: GalleryPhoto) => {
    setEditingId(photo.id);
    setCaptionDraft(photo.caption);
    onFeedback(null);
  };

  const handleSaveCaption = async (photoId: string) => {
    setIsSavingCaption(true);
    onFeedback(null);
    try {
      const res = await fetch(`/api/admin/content/gallery/${photoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caption: captionDraft.trim() }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        onFeedback({
          type: "error",
          message: json.error ?? "Gagal memperbarui keterangan foto.",
        });
      } else {
        setEditingId(null);
        onFeedback({
          type: "success",
          message: "Keterangan foto diperbarui.",
        });
        router.refresh();
      }
    } catch {
      onFeedback({
        type: "error",
        message: "Koneksi terputus saat menyimpan keterangan foto.",
      });
    } finally {
      setIsSavingCaption(false);
    }
  };

  const handleDeletePhoto = async (photo: GalleryPhoto) => {
    const label = photo.caption ? ` "${photo.caption}"` : " ini";
    if (!window.confirm(`Hapus foto galeri${label}?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/content/gallery/${photo.id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        onFeedback({
          type: "error",
          message: json.error ?? "Gagal menghapus foto galeri.",
        });
      } else {
        if (editingId === photo.id) {
          setEditingId(null);
        }
        onFeedback({
          type: "success",
          message: "Foto dihapus dari galeri.",
        });
        router.refresh();
      }
    } catch {
      onFeedback({
        type: "error",
        message: "Koneksi terputus saat menghapus foto galeri.",
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Panel Multi-Upload Foto */}
      <div className="border border-border-subtle bg-surface-alt p-5 sm:p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div className="space-y-1">
            <h3 className="font-display text-2xl text-text-primary">
              Unggah Foto Galeri
            </h3>
            <p className="text-xs text-text-secondary leading-[1.6]">
              Unggah foto dokumentasi latihan, belakang panggung, atau momen
              kebersamaan untuk tampil pada halaman publik{" "}
              <span className="text-text-primary">/galeri</span> dan cuplikan
              Beranda.
            </p>
          </div>
          <span className="numeric-tabular text-xs text-accent-gold shrink-0">
            {photos.length} foto tersimpan
          </span>
        </div>

        <div className="space-y-2 pt-1">
          <label
            htmlFor="gallery-bulk-upload"
            className="block text-xs uppercase tracking-[0.08em] text-text-secondary"
          >
            Pilih Satu atau Banyak Foto (JPG, PNG, WEBP)
          </label>
          <input
            id="gallery-bulk-upload"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            disabled={isBusy}
            onChange={async (e) => {
              const files = e.target.files;
              await handleBulkUpload(files);
              e.target.value = "";
            }}
            className="block w-full text-xs text-text-secondary file:mr-3 file:min-h-[44px] file:px-4 file:border file:border-border-strong file:bg-elevated file:text-xs file:font-medium file:uppercase file:tracking-[0.08em] file:text-text-primary hover:file:border-accent-gold cursor-pointer disabled:opacity-50"
          />
          <p className="text-[11px] text-text-muted leading-[1.5]">
            Bisa pilih banyak foto sekaligus (maks. {MAX_BATCH_UPLOAD_FILES} per
            unggahan). Foto di atas 5 MB otomatis dikompres sebelum diunggah.
          </p>
          {uploadProgress ? (
            <p role="status" className="text-xs text-accent-gold font-medium">
              {uploadProgress}
            </p>
          ) : null}
        </div>
      </div>

      {/* Daftar Foto Galeri */}
      {photos.length === 0 ? (
        <div className="border border-border-subtle bg-surface-alt p-8 text-center space-y-2">
          <p className="font-display text-2xl text-text-primary">
            Belum ada foto di galeri
          </p>
          <p className="text-xs sm:text-sm text-text-secondary max-w-md mx-auto leading-[1.6]">
            Pilih foto pada panel unggah di atas untuk langsung menampilkannya
            di halaman /galeri dan cuplikan Beranda.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
          {photos.map((photo) => {
            const isEditing = editingId === photo.id;

            return (
              <div
                key={photo.id}
                className="border border-border-subtle bg-surface-alt overflow-hidden flex flex-col"
              >
                <div className="bg-canvas overflow-hidden">
                  <Image
                    src={photo.image_url}
                    alt={photo.caption || "Foto galeri UKM Teater 28"}
                    width={photo.width ?? 1200}
                    height={photo.height ?? 900}
                    sizes="(max-width: 640px) 94vw, (max-width: 1024px) 46vw, 30vw"
                    className="w-full h-auto block"
                  />
                </div>

                <div className="p-3.5 space-y-3 border-t border-border-subtle">
                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={captionDraft}
                        onChange={(e) => setCaptionDraft(e.target.value)}
                        maxLength={240}
                        placeholder="Tulis keterangan singkat (opsional)..."
                        aria-label="Keterangan foto"
                        className="w-full min-h-[40px] px-3 bg-elevated border border-border-strong text-xs text-text-primary placeholder:text-text-muted"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isSavingCaption}
                          onClick={() => handleSaveCaption(photo.id)}
                          className="min-h-[36px] px-3 border border-accent-gold bg-elevated text-xs uppercase tracking-[0.08em] text-accent-gold hover:bg-accent-gold hover:text-canvas transition-colors"
                        >
                          {isSavingCaption ? "Menyimpan..." : "Simpan"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="min-h-[36px] px-3 border border-border-subtle text-xs uppercase tracking-[0.08em] text-text-secondary hover:text-text-primary"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-xs text-text-secondary leading-[1.5] min-h-[18px]">
                        {photo.caption || (
                          <span className="italic text-text-muted">
                            Tanpa keterangan
                          </span>
                        )}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => startEditCaption(photo)}
                          className="min-h-[36px] px-3 border border-border-strong text-xs uppercase tracking-[0.08em] text-text-primary hover:border-accent-red hover:text-accent-red"
                        >
                          Edit Keterangan
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePhoto(photo)}
                          className="min-h-[36px] px-3 border border-border-subtle text-xs uppercase tracking-[0.08em] text-status-error hover:border-status-error"
                        >
                          Hapus
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
