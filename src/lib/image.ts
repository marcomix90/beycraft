import { db } from './db';
import type { Part } from './types';

const SIZE = 320;

/** Crops a photo to a centered square, scales it down and encodes it compactly. */
export async function prepareImage(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.min(SIZE, side);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side,
    0, 0, canvas.width, canvas.height,
  );
  bitmap.close();
  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  // Older Safari versions cannot encode WebP and silently return PNG instead.
  const webp = await encode('image/webp');
  if (webp?.type === 'image/webp') return webp;
  const jpeg = await encode('image/jpeg');
  if (!jpeg) throw new Error('Bild konnte nicht verarbeitet werden.');
  return jpeg;
}

export async function savePartImage(partId: string, file: Blob) {
  const blob = await prepareImage(file);
  await db.partImages.put({ partId, blob, updatedAt: Date.now() });
}

export const deletePartImage = (partId: string) => db.partImages.delete(partId);

const WIKI_SUFFIX: Record<Part['type'], string> = { blade: '', ratchet: ' Ratchet', bit: ' Bit' };

/** Search page of the Beyblade fan wiki for this part (a link only; no images are copied). */
export function wikiUrl(part: Part): string {
  const query = `${part.name}${WIKI_SUFFIX[part.type]}`;
  return `https://beyblade.fandom.com/wiki/Special:Search?query=${encodeURIComponent(query)}`;
}
