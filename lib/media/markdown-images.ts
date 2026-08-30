import { getFullVariantsForStoragePaths } from '@/lib/db/media';
import type { MediaVariantRow } from '@/lib/db/types';

export type ImageVariantInfo = {
  srcSet: string;
  width: number;
  height: number;
};

const MEDIA_IMAGE_REGEX =
  /!\[[^\]]*\]\((\/media\/[^\s)]+)/g;

function extractMediaPaths(content: string): string[] {
  const paths = new Set<string>();

  for (const match of content.matchAll(MEDIA_IMAGE_REGEX)) {
    paths.add(match[1]);
  }

  return [...paths];
}

/**
 * Maps every markdown-pasted media URL in `content` to its full
 * set of responsive siblings, keyed by the exact `/media/...` path
 * as it appears in the markdown — regardless of which width variant
 * was actually pasted (480/800/1600 all resolve to the same map
 * entry, since real generated widths vary per source image and
 * can't be guessed from the URL alone).
 */
export async function buildMarkdownImageVariantMap(
  content: string,
): Promise<Map<string, ImageVariantInfo>> {
  const mediaPaths = extractMediaPaths(content);

  if (mediaPaths.length === 0) {
    return new Map();
  }

  const storagePaths = mediaPaths.map((mediaPath) =>
    mediaPath.replace(/^\/media\//, ''),
  );

  const variants = await getFullVariantsForStoragePaths(
    storagePaths,
  );

  const byMediaId = new Map<string, MediaVariantRow[]>();

  for (const variant of variants) {
    const existing = byMediaId.get(variant.media_id) ?? [];
    existing.push(variant);
    byMediaId.set(variant.media_id, existing);
  }

  const byStoragePath = new Map<string, MediaVariantRow[]>();

  for (const siblings of byMediaId.values()) {
    for (const variant of siblings) {
      byStoragePath.set(variant.storage_path, siblings);
    }
  }

  const map = new Map<string, ImageVariantInfo>();

  for (const mediaPath of mediaPaths) {
    const storagePath = mediaPath.replace(/^\/media\//, '');
    const siblings = byStoragePath.get(storagePath);

    if (!siblings) {
      continue;
    }

    const largest = siblings[siblings.length - 1];

    map.set(mediaPath, {
      srcSet: siblings
        .map((v) => `/media/${v.storage_path} ${v.width}w`)
        .join(', '),
      width: largest.width,
      height: largest.height,
    });
  }

  return map;
}
