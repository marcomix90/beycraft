// Pure image helpers (no DOM), so they can be unit tested.

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const ALPHA_EMPTY = 16;
const COLOR_TOLERANCE = 40;

/**
 * Finds the part of an image that is not background, so empty margins can be cut off.
 * Background is detected from the four corners: transparent corners (typical for wiki
 * PNGs) or four corners of the same colour (e.g. white). Photos without such a uniform
 * background are left as they are. A small padding is kept around the content.
 */
export function contentBox(data: Uint8ClampedArray, width: number, height: number, padding = 0.03): Box {
  const full = { x: 0, y: 0, w: width, h: height };
  const px = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    return [data[i], data[i + 1], data[i + 2], data[i + 3]];
  };
  const corners = [px(0, 0), px(width - 1, 0), px(0, height - 1), px(width - 1, height - 1)];
  const dist = (a: number[], b: number[]) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));

  let isBackground: (i: number) => boolean;
  if (corners.every((c) => c[3] < ALPHA_EMPTY)) {
    isBackground = (i) => data[i + 3] < ALPHA_EMPTY;
  } else if (corners.every((c) => c[3] > 240 && dist(c, corners[0]) < COLOR_TOLERANCE)) {
    const bg = [0, 1, 2].map((k) => Math.round(corners.reduce((s, c) => s + c[k], 0) / 4));
    isBackground = (i) =>
      data[i + 3] < ALPHA_EMPTY ||
      (Math.abs(data[i] - bg[0]) < COLOR_TOLERANCE &&
        Math.abs(data[i + 1] - bg[1]) < COLOR_TOLERANCE &&
        Math.abs(data[i + 2] - bg[2]) < COLOR_TOLERANCE);
  } else {
    return full;
  }

  let top = height, bottom = -1, left = width, right = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (isBackground((y * width + x) * 4)) continue;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
      if (x < left) left = x;
      if (x > right) right = x;
    }
  }
  if (bottom < 0) return full; // nothing but background

  const pad = Math.round(Math.max(right - left + 1, bottom - top + 1) * padding);
  const x = Math.max(0, left - pad);
  const y = Math.max(0, top - pad);
  return { x, y, w: Math.min(width, right + 1 + pad) - x, h: Math.min(height, bottom + 1 + pad) - y };
}

/** Output size: longest side at most `max`, aspect ratio kept, never enlarged. */
export function fitSize(w: number, h: number, max: number): { w: number; h: number } {
  const scale = Math.min(1, max / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) };
}
