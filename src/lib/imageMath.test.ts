import { describe, expect, it } from 'vitest';
import { contentBox, fitSize } from './imageMath';

/** Builds RGBA data filled with `bg`, with a rectangle of `fg` at (x, y, w, h). */
function image(width: number, height: number, bg: number[], fg: number[], rect: [number, number, number, number]) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const inside = x >= rect[0] && x < rect[0] + rect[2] && y >= rect[1] && y < rect[1] + rect[3];
      data.set(inside ? fg : bg, (y * width + x) * 4);
    }
  }
  return data;
}

const TRANSPARENT = [0, 0, 0, 0];
const WHITE = [255, 255, 255, 255];
const RED = [200, 30, 30, 255];

describe('contentBox', () => {
  it('cuts transparent margins of a tall image (e.g. a bit from the wiki)', () => {
    // 100 x 300 image, content 40 x 200 in the middle, reaching down to y = 250.
    const data = image(100, 300, TRANSPARENT, RED, [30, 50, 40, 200]);
    expect(contentBox(data, 100, 300, 0)).toEqual({ x: 30, y: 50, w: 40, h: 200 });
  });

  it('keeps a small padding around the content', () => {
    const data = image(100, 300, TRANSPARENT, RED, [30, 50, 40, 200]);
    // 3 % of 200 = 6 px on every side
    expect(contentBox(data, 100, 300)).toEqual({ x: 24, y: 44, w: 52, h: 212 });
  });

  it('cuts a uniform white background', () => {
    const data = image(80, 80, WHITE, RED, [10, 20, 30, 40]);
    expect(contentBox(data, 80, 80, 0)).toEqual({ x: 10, y: 20, w: 30, h: 40 });
  });

  it('never cuts into the content: the tip at the very edge stays', () => {
    const data = image(50, 120, TRANSPARENT, RED, [20, 0, 10, 120]);
    expect(contentBox(data, 50, 120)).toEqual({ x: 16, y: 0, w: 18, h: 120 });
  });

  it('leaves photos without uniform background alone', () => {
    const data = image(60, 60, WHITE, RED, [0, 0, 30, 30]); // one corner is red
    expect(contentBox(data, 60, 60)).toEqual({ x: 0, y: 0, w: 60, h: 60 });
  });

  it('returns the full image if there is only background', () => {
    const data = image(40, 40, TRANSPARENT, TRANSPARENT, [0, 0, 0, 0]);
    expect(contentBox(data, 40, 40)).toEqual({ x: 0, y: 0, w: 40, h: 40 });
  });
});

describe('fitSize', () => {
  it('keeps the aspect ratio and limits the longest side', () => {
    expect(fitSize(300, 900, 400)).toEqual({ w: 133, h: 400 });
    expect(fitSize(1200, 600, 400)).toEqual({ w: 400, h: 200 });
  });
  it('never enlarges small images', () => {
    expect(fitSize(120, 80, 400)).toEqual({ w: 120, h: 80 });
  });
});
