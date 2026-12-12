"use client";

import { useState } from "react";
import {
  MAIN_CREDIT_ROLES,
  PERFORMANCE_TEAM_ROLES,
  PRODUCTION_CREW_ROLE,
  PRODUCTION_LEAD_ROLES,
  splitNamesFromText,
  type PerformanceTeamRoleKey,
  type ProductionLeadRoleKey,
  type StructuredProductionCredits,
} from "@/lib/utils/production-credits";

interface ProductionCreditsEditorProps {
  value: StructuredProductionCredits;
  onChange: (next: StructuredProductionCredits) => void;
}

interface MultiNameFieldProps {
  id: string;
  label: string;
  badge?: string;
  placeholder: string;
  helperText?: string;
  names: string[];
  onChange: (names: string[]) => void;
}

function mergeUniqueNames(existing: string[], additions: string[]): string[] {
  if (additions.length === 0) return existing;
  const seen = new Set(existing.map((item) => item.toLowerCase()));
  const next = [...existing];
  for (const name of additions) {
    const lowered = name.toLowerCase();
    if (!seen.has(lowered)) {
      seen.add(lowered);
      next.push(name);
    }
  }
  return next;
}

function MultiNameField({
  id,
  label,
  badge,
  placeholder,
  helperText,
  names,
  onChange,
}: MultiNameFieldProps) {
  const [draft, setDraft] = useState("");

  const commitText = (rawText: string) => {
    const parsed = splitNamesFromText(rawText);
    if (parsed.length === 0) {
      setDraft("");
      return;
    }
    onChange(mergeUniqueNames(names, parsed));
    setDraft("");
  };

  const handleRemove = (indexToRemove: number) => {
    onChange(names.filter((_, index) => index !== indexToRemove));
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor={id}
            className="block text-xs uppercase tracking-[0.08em] text-text-secondary"
          >
            {label}
          </label>
          {badge ? (
            <span className="border border-accent-gold/50 bg-elevated px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.1em] text-accent-gold">
              {badge}
            </span>
          ) : null}
        </div>
        {names.length > 0 ? (
          <span className="numeric-tabular text-[11px] text-accent-gold">
            {names.length} orang
          </span>
        ) : null}
      </div>

      {names.length > 0 ? (
        <ul
          aria-label={`Daftar ${label}`}
          className="flex flex-wrap gap-1.5"
        >
          {names.map((name, idx) => (
            <li
              key={`${name.toLowerCase()}-${idx}`}
              className="inline-flex items-center gap-1.5 border border-border-subtle bg-elevated px-2.5 py-1 text-xs text-text-primary"
            >
              <span>{name}</span>
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                aria-label={`Hapus ${name}`}
                className="min-w-[24px] min-h-[24px] inline-flex items-center justify-center text-text-muted hover:text-status-error transition-colors"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commitText(draft);
            }
          }}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData("text");
            if (/[\r\n,;]/.test(pasted)) {
              e.preventDefault();
              commitText(draft ? `${draft}\n${pasted}` : pasted);
            }
          }}
          onBlur={() => {
            if (draft.trim()) {
              commitText(draft);
            }
          }}
          placeholder={placeholder}
          className="flex-1 min-w-0 min-h-[42px] px-3 bg-elevated border border-border-subtle focus:border-border-strong text-sm text-text-primary placeholder:text-text-muted"
        />
        <button
          type="button"
          onClick={() => commitText(draft)}
          disabled={!draft.trim()}
          className="min-h-[42px] px-3.5 border border-border-strong bg-elevated text-xs font-medium uppercase tracking-[0.08em] text-text-primary hover:border-accent-gold hover:text-accent-gold disabled:opacity-40 transition-colors shrink-0"
        >
          + Tambah
        </button>
      </div>

      {helperText ? (
        <p className="text-[11px] text-text-muted leading-[1.5]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

export function ProductionCreditsEditor({
  value,
  onChange,
}: ProductionCreditsEditorProps) {
  const actorRole = PERFORMANCE_TEAM_ROLES[0];
  const otherPerformanceRoles = PERFORMANCE_TEAM_ROLES.slice(1);

  const updatePerformanceRole = (
    roleKey: PerformanceTeamRoleKey,
    nextNames: string[]
  ) => {
    onChange({
      ...value,
      [roleKey]: nextNames,
    });
  };

  const updateProductionLeadRole = (
    roleKey: ProductionLeadRoleKey,
    nextNames: string[]
  ) => {
    onChange({
      ...value,
      [roleKey]: nextNames,
    });
  };

  return (
    <div className="space-y-4">
      {/* 1. Kredit Utama Pementasan */}
      <div className="border border-border-subtle bg-canvas/50 p-4 sm:p-5 space-y-4">
        <div className="space-y-1 border-b border-border-subtle pb-3">
          <h4 className="text-xs font-medium uppercase tracking-[0.12em] text-accent-gold">
            Kredit Utama Pementasan
          </h4>
          <p className="text-[11px] text-text-muted leading-[1.5]">
            Isi pimpinan kreatif utama. Pisahkan dengan koma bila lebih dari satu nama.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {MAIN_CREDIT_ROLES.map((role) => (
            <div key={role.key} className="space-y-1.5">
              <label
                htmlFor={`prod-credit-${role.key}`}
                className="block text-xs uppercase tracking-[0.08em] text-text-secondary"
              >
                {role.label}
              </label>
              <input
                id={`prod-credit-${role.key}`}
                type="text"
                value={value[role.key]}
                onChange={(e) =>
                  onChange({
                    ...value,
                    [role.key]: e.target.value,
                  })
                }
                placeholder={role.placeholder}
                className="w-full min-h-[44px] px-3 bg-elevated border border-border-subtle focus:border-border-strong text-sm text-text-primary placeholder:text-text-muted"
              />
            </div>
          ))}
        </div>
      </div>

      {/* 2. Tim Pementasan (Aktor paling pertama) */}
      <div className="border border-border-subtle bg-canvas/50 p-4 sm:p-5 space-y-5">
        <div className="space-y-1 border-b border-border-subtle pb-3">
          <h4 className="text-xs font-medium uppercase tracking-[0.12em] text-accent-gold">
            Tim Pementasan
          </h4>
          <p className="text-[11px] text-text-muted leading-[1.5]">
            Urutan di halaman publik: Aktor ditampilkan paling pertama, diikuti
            divisi pementasan lainnya. Bisa tambah banyak nama per bagian (atau
            tempel daftar dipisah koma/baris baru).
          </p>
        </div>

        {/* Aktor tampil penuh di paling atas */}
        <div className="pb-4 border-b border-border-subtle/70">
          <MultiNameField
            id={`prod-credit-${actorRole.key}`}
            label={actorRole.label}
            badge="Tampil pertama"
            placeholder={actorRole.placeholder}
            helperText="Ketik nama aktor lalu tekan Enter atau klik + Tambah. Bisa langsung tempel daftar nama."
            names={value[actorRole.key]}
            onChange={(nextNames) =>
              updatePerformanceRole(actorRole.key, nextNames)
            }
          />
        </div>

        {/* Divisi pementasan lainnya */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {otherPerformanceRoles.map((role) => (
            <MultiNameField
              key={role.key}
              id={`prod-credit-${role.key}`}
              label={role.label}
              placeholder={role.placeholder}
              names={value[role.key]}
              onChange={(nextNames) => updatePerformanceRole(role.key, nextNames)}
            />
          ))}
        </div>
      </div>

      {/* 3. Tim Keproduksian (Pimpinan Produksi, Stage Manager, Kerabat Produksi) */}
      <div className="border border-border-subtle bg-canvas/50 p-4 sm:p-5 space-y-5">
        <div className="space-y-1 border-b border-border-subtle pb-3">
          <h4 className="text-xs font-medium uppercase tracking-[0.12em] text-accent-gold">
            Tim Keproduksian
          </h4>
          <p className="text-[11px] text-text-muted leading-[1.5]">
            Isi pimpinan produksi, stage manager, serta seluruh nama kerabat
            produksi yang terlibat.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pb-4 border-b border-border-subtle/70">
          {PRODUCTION_LEAD_ROLES.map((role) => (
            <MultiNameField
              key={role.key}
              id={`prod-credit-${role.key}`}
              label={role.label}
              placeholder={role.placeholder}
              names={value[role.key]}
              onChange={(nextNames) =>
                updateProductionLeadRole(role.key, nextNames)
              }
            />
          ))}
        </div>

        <MultiNameField
          id={`prod-credit-${PRODUCTION_CREW_ROLE.key}`}
          label={PRODUCTION_CREW_ROLE.label}
          placeholder={PRODUCTION_CREW_ROLE.placeholder}
          helperText="Tekan Enter, klik + Tambah, atau tempel daftar nama sekaligus (dipisah baris baru atau koma)."
          names={value.kerabat_produksi}
          onChange={(nextNames) =>
            onChange({
              ...value,
              kerabat_produksi: nextNames,
            })
          }
        />
      </div>
    </div>
  );
}
