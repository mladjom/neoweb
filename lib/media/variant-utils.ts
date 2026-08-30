import type { MediaVariantRow } from '@/lib/db/types';
import type { MediaWithVariants } from '@/lib/db/media';
import type { MediaPickerItem } from '@/lib/db/types';

export function formatBytes(
  bytes: string | number | null,
): string {
  if (bytes === null) return '—';
  const n = Number(bytes);
  if (!Number.isFinite(n)) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function getThumbVariant(
  variants: MediaVariantRow[],
): MediaVariantRow | null {
  return variants.find((v) => v.variant === 'thumb') ?? null;
}

export function getLargestFullVariant(
  variants: MediaVariantRow[],
): MediaVariantRow | null {
  return (
    variants
      .filter((v) => v.variant === 'full')
      .sort((a, b) => b.width - a.width)[0] ?? null
  );
}

export function toMediaPickerItem(
  media: MediaWithVariants,
): MediaPickerItem {
  return {
    id: media.id,
    label: media.title ?? media.filename,
    thumbPath: media.variants.find((v) => v.variant === 'thumb')
      ?.storage_path,
    fullPath: media.variants.find((v) => v.variant === 'full')
      ?.storage_path ?? '',
    altText: media.alt_text,
    caption: media.caption ?? undefined,
  };
}