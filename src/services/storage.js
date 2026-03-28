/**
 * FILE STORAGE SERVICE
 * ══════════════════════════════════════════════════════════════════════
 * Abstraktionsschicht über Datei-Speicherung.
 *
 * AKTUELL:  Base44 Core.UploadFile
 *
 * MIGRATION → AWS S3 / Supabase Storage / Google Cloud Storage:
 *   1. Setze VITE_STORAGE_PROVIDER = "s3" | "supabase" | "custom"
 *   2. Setze VITE_STORAGE_ENDPOINT auf deinen Upload-Endpunkt
 *   3. Keine weiteren Änderungen im Rest der App nötig
 *
 * Dein Endpunkt erwartet:
 *   POST /storage/upload (multipart/form-data, field: "file")
 *   Response: { file_url: string }
 * ══════════════════════════════════════════════════════════════════════
 */

import { base44 } from "@/api/base44Client";

const STORAGE_PROVIDER = import.meta.env.VITE_STORAGE_PROVIDER || "base44";

/**
 * Lädt eine Datei hoch.
 * @param {File} file
 * @returns {Promise<{ file_url: string }>}
 */
export async function uploadFile(file) {
  switch (STORAGE_PROVIDER) {
    case "s3":
    case "supabase":
    case "custom": {
      const endpoint = import.meta.env.VITE_STORAGE_ENDPOINT;
      if (!endpoint) throw new Error("[Storage] VITE_STORAGE_ENDPOINT nicht gesetzt.");
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(endpoint, { method: "POST", body: formData });
      return res.json(); // { file_url: string }
    }
    case "base44":
    default:
      return base44.integrations.Core.UploadFile({ file });
  }
}

/**
 * Gibt die öffentliche URL einer Datei zurück.
 * Bei Base44 wird die URL beim Upload bereits zurückgegeben.
 * @param {string} fileUri
 * @returns {string}
 */
export function getFileUrl(fileUri) {
  // TODO (Migration): Baue S3/Supabase URL aus fileUri
  return fileUri;
}