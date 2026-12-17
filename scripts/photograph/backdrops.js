/**
 * Backgrounds for the plain set (scene.js), drawn by a shader behind the phone. Each is a GLSL
 * function `vec3 backdrop(vec2 uv, vec2 frag, float shade)`: uv is 0…1 (y up), frag the pixel
 * (gl_FragCoord), shade 0…1 where the phone's shadow falls. It returns the colour in sRGB.
 * Its settings come in as uniforms named after the keys of plainBackground in the driver.
 */

const NOISE = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
  float hash1(float x) { return hash(vec2(x, x * 1.618)); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; } return v; }
`;

/**
 * "Broken signal", after the textures board: analogue light on black. A colour field (deep
 * blue into violet into magenta) that breaks up like a scanned or dropped video frame,
 * shifting sideways in bands, its lower edge stepped; a red light leak down one side; a few
 * thin vertical light streaks; dust; fine scan lines and heavy grain over everything.
 */
export const brokenSignal = /* glsl */ `
  ${NOISE}
  uniform vec3 base; uniform vec3 blue; uniform vec3 violet; uniform vec3 magenta; uniform vec3 leak;
  uniform float seed; uniform float grainAmount; uniform float cell;

  vec3 backdrop(vec2 uv, vec2 frag, float shade) {
    vec2 px = frag / cell; // in pattern cells, so it looks the same at any size

    // Bands of rows shift sideways, as a broken frame does
    float band = floor(uv.y * 46.0 + seed);
    float shift = (hash1(band) - 0.5) * 0.16 * step(0.62, hash1(band + 7.0));
    float fine = floor(uv.y * 380.0);
    shift += (hash1(fine + seed) - 0.5) * 0.012;
    vec2 p = uv + vec2(shift, 0.0);

    // The field: soft cloud, strongest to the right and upper middle
    float n = fbm(p * vec2(2.2, 3.4) + seed);
    float field = smoothstep(0.38, 0.78, n + (p.x - 0.42) * 0.9 + (0.55 - abs(p.y - 0.58)) * 0.35);

    // Its lower edge stepped, like a blocky horizon
    float column = floor(p.x * 90.0);
    float edge = 0.16 + 0.09 * fbm(vec2(column * 0.045 + seed, 2.0)) + 0.05 * hash1(column + seed);
    field *= smoothstep(edge, edge + 0.004, p.y);
    // ...and a hard vertical cut on the left, the frame dropping out
    float cut = 0.18 + 0.05 * hash1(floor(uv.y * 23.0) + seed);
    field *= smoothstep(cut, cut + 0.003, p.x);

    // Blocky dropout inside it: rectangles of the field missing
    vec2 block = floor(p * vec2(9.0, 14.0));
    field *= 1.0 - 0.85 * step(0.9, hash(block + seed));

    // Its colour: blue at the bottom and left, violet, then magenta up the right
    vec3 col = mix(blue, violet, smoothstep(0.2, 0.75, n + p.y * 0.4));
    col = mix(col, magenta, smoothstep(0.62, 0.95, p.x + (p.y - 0.5) * 0.3 + (n - 0.5) * 0.4));
    // Scan texture inside the field: rows of slightly different brightness, specks
    col *= 0.78 + 0.32 * hash(vec2(floor(px.x * 0.5), floor(px.y)) + seed);
    // Uneven, like light on film: dark patches and brighter drifts through the field
    col *= 0.4 + 0.9 * smoothstep(0.25, 0.8, fbm(p * vec2(1.6, 5.5) + seed * 2.0 + 4.0));
    vec3 c = mix(base, col, field);

    // A red light leak down the right edge, uneven along its length
    float leakAmount = exp(-(1.0 - uv.x) * 26.0) * (0.55 + 0.45 * fbm(vec2(3.0, uv.y * 4.0) + seed));
    leakAmount += exp(-(1.0 - uv.x) * 7.0) * 0.18;
    c += leak * leakAmount;

    // Thin vertical light streaks, broken along their length
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      float x = 0.05 + 0.9 * hash1(fi * 3.1 + seed);
      float w = 0.0006 + 0.0012 * hash1(fi + 9.0);
      float on = step(0.45, noise(vec2(fi * 5.0, uv.y * 6.0 + seed)));
      float line = exp(-abs(uv.x - x - (hash1(floor(uv.y * 30.0) + fi) - 0.5) * 0.002) / w);
      c += mix(vec3(1.0, 0.75, 0.55), vec3(0.7, 0.8, 1.0), hash1(fi)) * line * on * 0.35;
    }

    // Dust: sparse specks
    // (per pixel pair, so they fall anywhere, not on a grid; a few larger, softer ones)
    float dust = step(0.99994, hash(floor(frag / 2.0) + seed * 3.0));
    dust += 0.6 * step(0.99997, hash(floor(frag / 5.0) + seed * 7.0));
    c += dust * 0.45;

    // Darker towards the corners, as a lens falls off
    c *= 1.0 - 0.4 * smoothstep(0.45, 1.0, length((uv - 0.5) * 1.35));

    // The phone's shadow
    c *= 1.0 - 0.75 * shade;

    // Fine scan lines, then heavy grain
    c *= 0.9 + 0.1 * step(0.5, fract(frag.y / (cell * 0.75)));
    float g = hash(frag + seed) + hash(frag * 1.7 + 3.1) - 1.0;
    c += g * grainAmount * (0.35 + 0.65 * (1.0 - c));
    return clamp(c, 0.0, 1.0);
  }
`;

/**
 * "Light leak", after the textures board: film that light reached through a gap, on
 * otherwise unexposed (black) stock. The leak burns in from the right edge, uneven along
 * it and streaked along the film's travel; its colour follows how hard it burned (deep red
 * at the faint edge, red, orange, yellow, cream white at the hottest), with the bright band
 * of the film's edge right at the border. A fainter, cooler leak from the top-left corner.
 * Organic film grain (clumped, slightly coloured), a little dust and a hair or two.
 */
export const lightLeak = /* glsl */ `
  ${NOISE}
  uniform vec3 base; uniform vec3 ember; uniform vec3 red; uniform vec3 orange; uniform vec3 yellow; uniform vec3 hot;
  uniform vec3 cool; uniform vec3 coolHot;
  uniform float seed; uniform float grainAmount; uniform float cell;

  /** How burned film looks at a given exposure (0 = black, 1 = orange, 1.5+ = white) */
  vec3 burn(float i) {
    vec3 c = mix(ember, red, smoothstep(0.02, 0.35, i));
    c = mix(c, orange, smoothstep(0.35, 0.8, i));
    c = mix(c, yellow, smoothstep(0.8, 1.15, i));
    c = mix(c, hot, smoothstep(1.15, 1.6, i));
    return c * smoothstep(0.0, 0.18, i);
  }

  vec3 backdrop(vec2 uv, vec2 frag, float shade) {
    vec3 c = base;

    // The main leak, from the right edge: its reach wavers along the edge, it streaks along
    // the film's travel (up and down), and it's strongest in the lower half
    float d = 1.0 - uv.x;
    float reach = 0.1 + 0.16 * fbm(vec2(1.7, uv.y * 1.8) + seed);
    float streaks = 0.65 + 0.55 * fbm(vec2(uv.x * 3.5, uv.y * 0.5) + seed * 1.3);
    float leak = exp(-d / reach) * streaks * (0.75 + 0.5 * smoothstep(0.95, 0.2, uv.y));
    // The film's edge: a bright band right at the border, its inner side ragged
    float rag = 0.018 + 0.012 * noise(vec2(3.0, uv.y * 40.0) + seed);
    leak += 0.9 * smoothstep(rag, rag * 0.35, d) * (0.85 + 0.3 * noise(vec2(5.0, uv.y * 8.0)));
    // A soft bloom where it's hottest, spilling further in
    leak += 0.35 * exp(-length((uv - vec2(1.02, 0.32)) * vec2(1.6, 0.9)) / 0.28);
    c += burn(leak * 1.35);

    // A fainter, cooler leak from the top-left corner
    float corner = exp(-length((uv - vec2(-0.08, 1.06)) * vec2(1.0, 1.5)) / 0.33);
    corner *= 0.6 + 0.6 * fbm(uv * vec2(1.5, 3.0) + seed * 2.1);
    c += mix(cool, coolHot, smoothstep(0.5, 1.1, corner)) * corner * 0.9;

    // Light spreading through the film (halation): everything bright warms its surroundings
    c += vec3(0.9, 0.25, 0.08) * 0.06 * smoothstep(0.1, 1.0, leak);

    // Dust: soft specks, and a hair or two
    vec2 dc = floor(frag / (cell * 3.0));
    vec2 df = fract(frag / (cell * 3.0)) - 0.5;
    float speck = step(0.9985, hash(dc + seed * 5.0)) * smoothstep(0.32, 0.05, length(df));
    c += speck * 0.35;
    for (int i = 0; i < 2; i++) {
      float fi = float(i);
      float y0 = 0.15 + 0.6 * hash1(fi + seed), len = 0.12 + 0.1 * hash1(fi * 2.0 + seed);
      float x = 0.12 + 0.7 * hash1(fi * 3.7 + seed) + 0.015 * sin(uv.y * 23.0 + fi * 4.0);
      float on = step(y0, uv.y) * step(uv.y, y0 + len);
      c += vec3(0.55) * on * exp(-abs(uv.x - x) * 2600.0) * 0.6;
    }

    // Unexposed film is never quite flat: a faint mottle in the black
    c += base * 0.6 * (fbm(uv * 6.0 + seed * 3.0) - 0.5);

    // The phone's shadow (in front of the leak), then the lens falling off at the corners
    c *= 1.0 - 0.45 * shade;
    c *= 1.0 - 0.3 * smoothstep(0.5, 1.05, length((uv - 0.5) * 1.35));

    // Film grain: clumped, strongest in the mid-tones, faintly coloured
    vec2 gp = frag / max(cell * 0.6, 1.0);
    float g = (noise(gp) + noise(gp * 1.7 + 17.3) - 1.0) * 0.7 + (hash(frag + seed) - 0.5) * 0.6;
    float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
    float weight = 0.35 + 1.3 * lum * (1.0 - lum) * 2.0;
    vec3 chroma = vec3(hash(frag * 1.31 + 2.0), hash(frag * 0.77 + 5.0), hash(frag * 1.93 + 9.0)) - 0.5;
    c += (g + chroma * 0.25) * grainAmount * weight;
    return clamp(c, 0.0, 1.0);
  }
`;

/**
 * "Corner leak", a second film light leak: the commonest kind, light in at the edge of the
 * camera back. A large, uneven bloom from the top-left corner, its edge warped and
 * blotchy, burned yellow-white where it got in and falling through orange to a deep red
 * fringe; and a narrow, hard-edged red strip along the bottom, where light grazed the
 * film gate. Colour follows exposure as on colour negative (stray light reaches the red
 * layer first). On black, with grain, dust and a hair or two.
 */
export const cornerLeak = /* glsl */ `
  ${NOISE}
  uniform vec3 base; uniform vec3 ember; uniform vec3 red; uniform vec3 orange; uniform vec3 yellow; uniform vec3 hot;
  uniform float seed; uniform float grainAmount; uniform float cell;

  vec3 burn(float i) {
    vec3 c = mix(ember, red, smoothstep(0.02, 0.35, i));
    c = mix(c, orange, smoothstep(0.35, 0.8, i));
    c = mix(c, yellow, smoothstep(0.8, 1.15, i));
    c = mix(c, hot, smoothstep(1.15, 1.6, i));
    return c * smoothstep(0.0, 0.18, i);
  }

  vec3 backdrop(vec2 uv, vec2 frag, float shade) {
    vec3 c = base;

    // The bloom: distance from the corner, warped by noise so its edge is blotchy, not round
    vec2 w = uv + 0.12 * (vec2(fbm(uv * 2.3 + seed), fbm(uv * 2.3 + seed + 9.1)) - 0.5);
    vec2 q = (w - vec2(-0.04, 1.04)) * vec2(1.0, 1.25);
    float r = length(q) + 0.08 * (fbm(w * 5.0 + seed * 2.0) - 0.5);
    float exposure = 1.75 * exp(-r / 0.3);
    // Streaks across it, along the film's travel
    exposure *= 0.75 + 0.45 * fbm(vec2(uv.x * 7.0, uv.y * 0.8) + seed * 1.4);

    // The strip along the bottom: hard at the edge, soft on its inner side, uneven along it
    float edge = 0.028 + 0.01 * noise(vec2(uv.x * 30.0, 2.0) + seed);
    float strip = smoothstep(edge, edge * 0.4, uv.y) + 0.35 * exp(-uv.y / 0.06);
    exposure += strip * (0.55 + 0.4 * fbm(vec2(uv.x * 3.0, 1.0) + seed));

    c += burn(exposure * 1.15);
    c += vec3(0.9, 0.22, 0.06) * 0.05 * smoothstep(0.15, 1.2, exposure);

    // Dust and a hair or two
    vec2 dc = floor(frag / (cell * 3.0));
    vec2 df = fract(frag / (cell * 3.0)) - 0.5;
    c += step(0.9985, hash(dc + seed * 5.0)) * smoothstep(0.32, 0.05, length(df)) * 0.35;
    for (int i = 0; i < 2; i++) {
      float fi = float(i);
      float y0 = 0.3 + 0.5 * hash1(fi + seed), len = 0.1 + 0.1 * hash1(fi * 2.0 + seed);
      float x = 0.1 + 0.8 * hash1(fi * 3.7 + seed) + 0.015 * sin(uv.y * 23.0 + fi * 4.0);
      float on = step(y0, uv.y) * step(uv.y, y0 + len);
      c += vec3(0.55) * on * exp(-abs(uv.x - x) * 2600.0) * 0.6;
    }

    // The unexposed black's faint mottle
    c += base * 0.6 * (fbm(uv * 6.0 + seed * 3.0) - 0.5);

    // The window's shadow, then the lens falling off at the corners
    c *= 1.0 - 0.5 * shade;
    c *= 1.0 - 0.25 * smoothstep(0.55, 1.1, length((uv - 0.5) * 1.35));

    // Film grain: clumped, strongest in the mid-tones, faintly coloured
    vec2 gp = frag / max(cell * 0.6, 1.0);
    float g = (noise(gp) + noise(gp * 1.7 + 17.3) - 1.0) * 0.7 + (hash(frag + seed) - 0.5) * 0.6;
    float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
    float weight = 0.35 + 1.3 * lum * (1.0 - lum) * 2.0;
    vec3 chroma = vec3(hash(frag * 1.31 + 2.0), hash(frag * 0.77 + 5.0), hash(frag * 1.93 + 9.0)) - 0.5;
    c += (g + chroma * 0.25) * grainAmount * weight;
    return clamp(c, 0.0, 1.0);
  }
`;

/** One flat colour, the phone's soft shadow on it and nothing else: no grain, so it matches
 *  the page colour it sits on */
export const solid = /* glsl */ `
  uniform vec3 base;
  vec3 backdrop(vec2 uv, vec2 frag, float shade) { return base * (1.0 - shade); }
`;

export const backdrops = { brokenSignal, lightLeak, cornerLeak, solid };
