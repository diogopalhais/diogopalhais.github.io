/**
 * The perspective map (a homography) that takes a flat rectangle onto four points: how a
 * screen, seen at an angle in a photo, sits in it. Shared by scripts/prepare-mockup.mjs,
 * which finds a photo's screen, and components/mockup/PhotoMockup.astro, which lays a
 * screenshot onto it.
 */
export type Point = [number, number];

export interface Quad {
  topLeft: Point;
  topRight: Point;
  bottomRight: Point;
  bottomLeft: Point;
}

/** Row-major 3×3: (u, v) from 0 to 1 across the rectangle → (x, y) in the photo */
export type Homography = [number, number, number, number, number, number, number, number, number];

export function homography({ topLeft: [x0, y0], topRight: [x1, y1], bottomRight: [x2, y2], bottomLeft: [x3, y3] }: Quad): Homography {
  const [dx1, dx2, dy1, dy2] = [x1 - x2, x3 - x2, y1 - y2, y3 - y2];
  const [sx, sy] = [x0 - x1 + x2 - x3, y0 - y1 + y2 - y3];
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den;
  const h = (dx1 * sy - sx * dy1) / den;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
}

/** The map back: a point of the photo → (u, v) across the rectangle */
export function invert([a, b, c, d, e, f, g, h, i]: Homography): Homography {
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [A, -(b * i - c * h), b * f - c * e, B, a * i - c * g, -(a * f - c * d), C, -(a * h - b * g), a * e - b * d].map(
    (v) => v / det,
  ) as Homography;
}

/**
 * As a CSS transform, for an element `width` × `height` px laid out at the photo's top left
 * with `transform-origin: 0 0`: its corners land on the four points, in the photo's pixels
 */
export function toMatrix3d([a, b, c, d, e, f, g, h]: Homography, width: number, height: number): string {
  const n = (v: number) => Number(v.toPrecision(8));
  return `matrix3d(${[a / width, d / width, 0, g / width, b / height, e / height, 0, h / height, 0, 0, 1, 0, c, f, 0, 1].map(n).join(', ')})`;
}
