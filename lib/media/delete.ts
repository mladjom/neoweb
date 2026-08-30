import { getMediaUsage, hardDeleteMedia } from '@/lib/db/media';
import { removeStoredFiles } from '@/lib/media/image-pipeline';

export type HardDeleteMediaResult =
  | { ok: true }
  | { ok: false; reason: 'inUse' }
  | { ok: false; reason: 'notFound' };

/**
 * Hard-deletes a media asset: checks usage, deletes the DB row
 * (cascading to variants/relations), and removes the physical
 * files — the one place this three-step sequence should exist,
 * rather than each page reimplementing it independently.
 */
export async function hardDeleteMediaWithFiles(
  id: string,
): Promise<HardDeleteMediaResult> {
  const usage = await getMediaUsage(id);

  if (usage.articles.length > 0 || usage.projects.length > 0) {
    return { ok: false, reason: 'inUse' };
  }

  const deleted = await hardDeleteMedia(id);

  if (!deleted) {
    return { ok: false, reason: 'notFound' };
  }

  await removeStoredFiles(deleted.variants.map((v) => v.storage_path));

  return { ok: true };
}