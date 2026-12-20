import type { Part, PartVariant } from './types';

/** Parts of these types can have variants (for now only ratchets). */
export const VARIANT_TYPES: Part['type'][] = ['ratchet'];

export const variantKey = (partId: string, variantId: string) => `${partId}#${variantId}`;
export const newVariantId = () => crypto.randomUUID().slice(0, 8);
export const totalOwned = (variants: PartVariant[]) => variants.reduce((sum, v) => sum + Math.max(0, v.owned), 0);

export function findVariant(part: Part | undefined, id: string | null | undefined): PartVariant | undefined {
  return id ? part?.variants?.find((v) => v.id === id) : undefined;
}

/** Variants that may be used: only owned ones (if any are owned) when `ownedOnly`. */
function usable(part: Part, ownedOnly: boolean): PartVariant[] {
  const all = part.variants ?? [];
  const owned = all.filter((v) => v.owned > 0);
  return ownedOnly && owned.length ? owned : all;
}

/** The variant to use when none was chosen: the first usable one, or null without variants. */
export function defaultVariant(part: Part | undefined, ownedOnly = true): string | null {
  return part ? (usable(part, ownedOnly)[0]?.id ?? null) : null;
}

/** A random usable variant (the part itself is picked first, so variants don't make it more likely). */
export function pickVariant(part: Part | undefined, ownedOnly = true, rand = Math.random): string | null {
  const list = part ? usable(part, ownedOnly) : [];
  return list.length ? list[Math.floor(rand() * list.length)].id : null;
}

/**
 * Which stored photo shows this part: the chosen variant's photo; without a valid choice
 * the first variant that has a photo, then the part's own photo.
 */
export function imageKeyFor(part: Part, variantId: string | null | undefined, hasImage: (key: string) => boolean): string {
  const variants = part.variants ?? [];
  if (!variants.length) return part.id;
  const chosen = findVariant(part, variantId);
  if (chosen) return variantKey(part.id, chosen.id);
  const withPhoto = variants.find((v) => hasImage(variantKey(part.id, v.id)));
  if (withPhoto) return variantKey(part.id, withPhoto.id);
  return hasImage(part.id) ? part.id : variantKey(part.id, variants[0].id);
}
