import { randomUUID } from "node:crypto";
import { knex } from "../../knex/index.js";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

// Ids are UUIDs, or numeric timestamps for files imported from the legacy S3 bucket
export const FILE_ID_PATTERN = /^[A-Za-z0-9-]{1,64}$/;

/**
 * Determines the content type from the file's magic bytes. Only images and PDFs are accepted
 * (SVG and HTML are intentionally excluded since they can carry scripts).
 */
export function detectContentType(data: Buffer): string | undefined {
  if (data.length >= 8 && data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) {
    return "image/jpeg";
  }
  const head6 = data.subarray(0, 6).toString("latin1");
  if (head6 === "GIF87a" || head6 === "GIF89a") {
    return "image/gif";
  }
  if (data.length >= 12 && data.subarray(0, 4).toString("latin1") === "RIFF" && data.subarray(8, 12).toString("latin1") === "WEBP") {
    return "image/webp";
  }
  // The PDF header may be preceded by a little junk per the spec
  if (data.subarray(0, 1024).includes("%PDF-")) {
    return "application/pdf";
  }
  return undefined;
}

export async function storeFile(data: Buffer, contentType: string, id: string = randomUUID()): Promise<string> {
  await knex("UploadedFiles").insert({ id, contentType, data });
  return id;
}

export async function getFile(id: string): Promise<{ contentType: string, data: Buffer } | undefined> {
  return await knex("UploadedFiles").where({ id }).first("contentType", "data");
}

/**
 * Deletes files older than a day that are not referenced anywhere. The age cutoff covers files that
 * were just uploaded but not yet saved onto the thing that uses them.
 * Any new place a file id is stored must be added to the NOT EXISTS list below.
 */
export async function deleteUnusedFiles(): Promise<number> {
  const result = await knex.raw(`
    delete from "UploadedFiles" f
    where f."createdAt" < now() - interval '1 day'
      and not exists (select 1 from "Makerspaces" x where x."imageUrl" = f.id)
      and not exists (select 1 from "Equipment" x where x."imageUrl" = f.id)
      and not exists (select 1 from "InventoryItem" x where x."image" = f.id)
      and not exists (select 1 from "ToolItemTypes" x where x."imageUrl" = f.id)
      and not exists (select 1 from "MaintenanceTickets" x where x."imageUrl" = f.id)
      and not exists (select 1 from "Themes" x where x."logo" = f.id)
      and not exists (select 1 from "TrainingModule" x where x."quiz"::text like '%' || f.id || '%')
      and not exists (select 1 from "SiteBranding" x where x."overrides"::text like '%' || f.id || '%')
  `);
  return result.rowCount ?? 0;
}
