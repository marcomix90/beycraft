import { db } from './db';
import { contentBox, fitSize } from './imageMath';
import type { Part } from './types';

/** Longest side of stored photos. */
const MAX_SIDE = 400;
/** Larger inputs are scaled down before the margin detection (speed). */
const MAX_ANALYSIS_SIDE = 1200;

/**
 * Prepares a photo for storage: the whole picture is kept (no square crop, so e.g. the
 * tip of a tall bit stays visible), empty margins around the part are removed, and the
 * result is scaled down. Transparency is kept (WebP); for the JPEG fallback a white
 * background is used instead of black.
 */
export async function prepareImage(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const work = fitSize(bitmap.width, bitmap.height, MAX_ANALYSIS_SIDE);
  const source = document.createElement('canvas');
  source.width = work.w;
  source.height = work.h;
  const sctx = source.getContext('2d', { willReadFrequently: true })!;
  sctx.imageSmoothingQuality = 'high';
  sctx.drawImage(bitmap, 0, 0, work.w, work.h);
  bitmap.close();

  const box = contentBox(sctx.getImageData(0, 0, work.w, work.h).data, work.w, work.h);
  const size = fitSize(box.w, box.h, MAX_SIDE);
  const render = (background?: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = size.w;
    canvas.height = size.h;
    const ctx = canvas.getContext('2d')!;
    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, size.w, size.h);
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, box.x, box.y, box.w, box.h, 0, 0, size.w, size.h);
    return canvas;
  };
  const encode = (canvas: HTMLCanvasElement, type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));

  // Older Safari versions cannot encode WebP and silently return PNG instead.
  const webp = await encode(render(), 'image/webp');
  if (webp?.type === 'image/webp') return webp;
  const jpeg = await encode(render('#ffffff'), 'image/jpeg');
  if (!jpeg) throw new Error('Bild konnte nicht verarbeitet werden.');
  return jpeg;
}

export async function savePartImage(partId: string, file: Blob) {
  const blob = await prepareImage(file);
  await db.partImages.put({ partId, blob, updatedAt: Date.now() });
}

export const deletePartImage = (partId: string) => db.partImages.delete(partId);

/** Moves a stored photo to another key (used when a part gets or loses variants). */
export async function moveImage(from: string, to: string) {
  await db.transaction('rw', db.partImages, async () => {
    const img = await db.partImages.get(from);
    if (!img) return;
    await db.partImages.put({ ...img, partId: to, updatedAt: Date.now() });
    await db.partImages.delete(from);
  });
}

const WIKI_SUFFIX: Record<Part['type'], string> = { blade: '', ratchet: ' Ratchet', bit: ' Bit' };

/** Search page of the Beyblade fan wiki for this part (a link only; no images are copied). */
export function wikiUrl(part: Part): string {
  const query = `${part.name}${WIKI_SUFFIX[part.type]}`;
  return `https://beyblade.fandom.com/wiki/Special:Search?query=${encodeURIComponent(query)}`;
}
