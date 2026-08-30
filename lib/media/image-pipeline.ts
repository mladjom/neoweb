import { randomUUID } from 'crypto';
import {
  mkdir,
  unlink,
  writeFile,
} from 'fs/promises';
import path from 'path';

import sharp from 'sharp';

const MEDIA_ROOT =
  process.env.MEDIA_STORAGE_PATH ?? '/app/media';

const WIDTHS = [480, 800, 1600] as const;
const THUMB_WIDTH = 320;
const WEBP_QUALITY = 80;

/*
 * Shared with next.config.ts's Server Action bodySizeLimit via the
 * same MAX_UPLOAD_MB env var. nginx's client_max_body_size
 * (nginx/conf.d/neoweb.conf) is a separate process reading a static
 * config file and can't pull from this env var without switching to
 * nginx's envsubst-template mechanism; keep it in sync by hand.
 */
const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB ?? 12);
const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;

const ACCEPTED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
] as const;

export class ImageValidationError extends Error {}

export type GeneratedVariant = {
  variant: 'thumb' | 'full';
  width: number;
  height: number;
  storagePath: string;
  mimeType: 'image/webp';
  sizeBytes: number;
};

export type ProcessedImage = {
  slugBase: string;
  variants: GeneratedVariant[];
};

function shortId(): string {
  return randomUUID().split('-')[0];
}

function safeSlugSegment(slug: string): string {
  return (
    slug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'image'
  );
}

function getAbsolutePath(
  storagePath: string,
): string {
  return path.join(MEDIA_ROOT, storagePath);
}

async function ensureDirectories(): Promise<void> {
  await Promise.all([
    mkdir(path.join(MEDIA_ROOT, 'full'), {
      recursive: true,
    }),
    mkdir(path.join(MEDIA_ROOT, 'thumb'), {
      recursive: true,
    }),
  ]);
}

async function removeGeneratedFiles(
  variants: GeneratedVariant[],
): Promise<void> {
  await Promise.all(
    variants.map(async (variant) => {
      try {
        await unlink(
          getAbsolutePath(variant.storagePath),
        );
      } catch {
        // File may not have been written yet, or was
        // already removed — either way, nothing to do.
      }
    }),
  );
}

export async function processUploadedImage(
  buffer: Buffer,
  mimeType: string,
  slug: string,
): Promise<ProcessedImage> {
  if (buffer.byteLength === 0) {
    throw new ImageValidationError(
      'fileEmpty',
    );
  }

  if (buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new ImageValidationError(
      'fileTooLarge',
    );
  }

  if (
    !ACCEPTED_MIME_TYPES.includes(
      mimeType as (typeof ACCEPTED_MIME_TYPES)[number],
    )
  ) {
    throw new ImageValidationError(
      'unsupportedType',
    );
  }

  try {
    // failOn: 'error' allows real-world phone exports with
    // harmless ICC-profile or metadata warnings to decode.
    const metadata = await sharp(buffer, {
      failOn: 'error',
    }).metadata();

    if (!metadata.width || !metadata.height) {
      throw new ImageValidationError(
        'unreadableImage',
      );
    }
  } catch (error) {
    if (error instanceof ImageValidationError) {
      throw error;
    }

    throw new ImageValidationError(
      'unreadableImage',
    );
  }

  const slugBase = `${safeSlugSegment(slug)}-${shortId()}`;

  await ensureDirectories();

  const variants: GeneratedVariant[] = [];
  const generatedFullWidths = new Set<number>();

  try {
    /*
     * Full-size responsive variants.
     *
     * withoutEnlargement means an image smaller than the
     * requested width is kept at its original size.
     *
     * Several requested widths can therefore produce the
     * same actual width. For example, a 524px image produces:
     *
     *   480 -> 480
     *   800 -> 524
     *   1600 -> 524
     *
     * Only one variant for each actual width is stored.
     */
    for (const targetWidth of WIDTHS) {
      const { data, info } = await sharp(buffer)
        .rotate()
        .resize({
          width: targetWidth,
          withoutEnlargement: true,
        })
        .webp({
          quality: WEBP_QUALITY,
        })
        .toBuffer({
          resolveWithObject: true,
        });

      if (generatedFullWidths.has(info.width)) {
        continue;
      }

      generatedFullWidths.add(info.width);

      const filename =
        `${slugBase}-${info.width}.webp`;

      const storagePath =
        `full/${filename}`;

      await writeFile(
        getAbsolutePath(storagePath),
        data,
      );

      variants.push({
        variant: 'full',
        width: info.width,
        height: info.height,
        storagePath,
        mimeType: 'image/webp',
        sizeBytes: data.byteLength,
      });
    }

    /*
     * Thumbnail.
     */
    const {
      data: thumbData,
      info: thumbInfo,
    } = await sharp(buffer)
      .rotate()
      .resize({
        width: THUMB_WIDTH,
        withoutEnlargement: true,
      })
      .webp({
        quality: WEBP_QUALITY,
      })
      .toBuffer({
        resolveWithObject: true,
      });

    const thumbFilename =
      `${slugBase}-thumb.webp`;

    const thumbStoragePath =
      `thumb/${thumbFilename}`;

    await writeFile(
      getAbsolutePath(thumbStoragePath),
      thumbData,
    );

    variants.push({
      variant: 'thumb',
      width: thumbInfo.width,
      height: thumbInfo.height,
      storagePath: thumbStoragePath,
      mimeType: 'image/webp',
      sizeBytes: thumbData.byteLength,
    });

    return {
      slugBase,
      variants,
    };
  } catch (error) {
    await removeGeneratedFiles(variants);
    throw error;
  }
}

/**
 * Remove all files generated by processUploadedImage().
 *
 * Used when filesystem processing succeeded but the subsequent
 * database operation failed — keeps disk and DB from silently
 * diverging when createMedia()'s transaction rolls back.
 */
export async function cleanupProcessedImage(
  processed: ProcessedImage,
): Promise<void> {
  await removeGeneratedFiles(
    processed.variants,
  );
}

/**
 * Regenerates variants from an existing WebP buffer.
 *
 * Used by rename, which re-derives from the current largest
 * available WebP file. Duplicate actual widths are skipped
 * when the source image is smaller than one or more targets.
 */
export async function regenerateVariants(
  sourceBuffer: Buffer,
  newSlug: string,
): Promise<ProcessedImage> {
  const slugBase = `${safeSlugSegment(newSlug)}-${shortId()}`;

  await ensureDirectories();

  const variants: GeneratedVariant[] = [];
  const generatedFullWidths = new Set<number>();

  try {
    for (const targetWidth of WIDTHS) {
      const { data, info } = await sharp(sourceBuffer)
        .resize({
          width: targetWidth,
          withoutEnlargement: true,
        })
        .webp({
          quality: WEBP_QUALITY,
        })
        .toBuffer({
          resolveWithObject: true,
        });

      if (generatedFullWidths.has(info.width)) {
        continue;
      }

      generatedFullWidths.add(info.width);

      const filename =
        `${slugBase}-${info.width}.webp`;

      const storagePath =
        `full/${filename}`;

      await writeFile(
        getAbsolutePath(storagePath),
        data,
      );

      variants.push({
        variant: 'full',
        width: info.width,
        height: info.height,
        storagePath,
        mimeType: 'image/webp',
        sizeBytes: data.byteLength,
      });
    }

    const {
      data: thumbData,
      info: thumbInfo,
    } = await sharp(sourceBuffer)
      .resize({
        width: THUMB_WIDTH,
        withoutEnlargement: true,
      })
      .webp({
        quality: WEBP_QUALITY,
      })
      .toBuffer({
        resolveWithObject: true,
      });

    const thumbFilename =
      `${slugBase}-thumb.webp`;

    const thumbStoragePath =
      `thumb/${thumbFilename}`;

    await writeFile(
      getAbsolutePath(thumbStoragePath),
      thumbData,
    );

    variants.push({
      variant: 'thumb',
      width: thumbInfo.width,
      height: thumbInfo.height,
      storagePath: thumbStoragePath,
      mimeType: 'image/webp',
      sizeBytes: thumbData.byteLength,
    });

    return {
      slugBase,
      variants,
    };
  } catch (error) {
    await removeGeneratedFiles(variants);
    throw error;
  }
}

/**
 * Removes files by their storage_path — used after a successful
 * rename (recordRename() has already moved the DB pointers to
 * the new files) to clean up the now-orphaned old ones, and by
 * hardDeleteMedia()'s caller to remove files after the DB row
 * is gone.
 */
export async function removeStoredFiles(
  storagePaths: string[],
): Promise<void> {
  await Promise.all(
    storagePaths.map(async (storagePath) => {
      try {
        await unlink(getAbsolutePath(storagePath));
      } catch {
        // Already gone — fine.
      }
    }),
  );
}