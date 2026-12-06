import { liveQuery } from 'dexie';
import { SvelteMap } from 'svelte/reactivity';
import { db } from './db';

/**
 * Object URLs for all part photos, keyed by part id. Kept up to date with the database;
 * URLs of replaced or deleted photos are revoked so they don't leak memory.
 */
export const imageUrls = new SvelteMap<string, string>();
const versions = new Map<string, number>();

liveQuery(() => db.partImages.toArray()).subscribe((images) => {
  const seen = new Set<string>();
  for (const img of images) {
    seen.add(img.partId);
    if (versions.get(img.partId) === img.updatedAt) continue;
    const old = imageUrls.get(img.partId);
    if (old) URL.revokeObjectURL(old);
    imageUrls.set(img.partId, URL.createObjectURL(img.blob));
    versions.set(img.partId, img.updatedAt);
  }
  for (const id of [...imageUrls.keys()]) {
    if (seen.has(id)) continue;
    URL.revokeObjectURL(imageUrls.get(id)!);
    imageUrls.delete(id);
    versions.delete(id);
  }
});
