/** Full-screen scene: two pictures with depth, and the fracture that swaps them. */
export const STAGE_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

export const STAGE_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform vec2 uMouse;
uniform float uTime, uCut, uFlash, uVeil;
uniform float uCyber;                // 1: the futuristic look
uniform float uRainA, uRainB;

uniform sampler2D uMapA, uMapB, uDepthA, uDepthB;
uniform float uHasA, uHasB;          // 0: the empty night (Odin's bust)
uniform vec2 uFocusA, uFocusB;       // picture space, bottom-left origin
uniform vec2 uSpanA, uSpanB;         // part of the picture the file holds: left, width
uniform float uSubjectA, uSubjectB;
uniform float uDollyA, uDollyB, uZoomA, uZoomB;
uniform float uStormA, uStormB;

const float PIC = 1.7684;            // picture aspect
const vec3 NIGHT = vec3(0.0044, 0.0103, 0.0116); // the night token, linear
const vec3 RUNE = vec3(0.028, 0.65, 0.53);

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 19.19)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; }
  return v;
}

/** Screen to picture, object-fit: cover, keeping the subject in a narrow crop. */
vec2 cover(vec2 uv, float subject) {
  float a = uRes.x / uRes.y;
  if (a > PIC) return vec2(uv.x, (uv.y - 0.5) * PIC / a + 0.5);
  float w = a / PIC;
  return vec2(clamp(subject - w * 0.5, 0.0, 1.0 - w) + uv.x * w, uv.y);
}

vec3 night(vec2 uv) {
  float a = uRes.x / uRes.y;
  vec2 c = vec2(a > 1.0 ? 0.68 : 0.5, a > 1.0 ? 0.52 : 0.64);
  float d = length((uv - c) * vec2(a, 1.0));
  float fog = fbm(uv * vec2(a, 1.0) * 2.2 + vec2(uTime * 0.02, -uTime * 0.012));
  vec3 col = NIGHT + RUNE * 0.075 * smoothstep(0.95, 0.0, d) * (0.55 + fog * 0.9);
  return col + vec3(0.52, 0.25, 0.08) * 0.035 * smoothstep(0.75, 0.0, length((uv - c + vec2(0.0, 0.5)) * vec2(a, 1.0)));
}

/** Fine rain: streaks in slanted columns, each one falling at its own pace. */
float drops(vec2 uv, float scale, float speed) {
  vec2 p = vec2(uv.x * uRes.x / uRes.y + uv.y * 0.12, uv.y) * vec2(scale, scale * 0.07);
  float lane = floor(p.x);
  p.y += uTime * speed * (0.75 + hash(vec2(lane, 1.7)) * 0.5) + hash(vec2(lane, 9.1)) * 20.0;
  float on = step(0.72, hash(vec2(lane, floor(p.y))));
  float x = abs(fract(p.x) - 0.5), y = fract(p.y);
  return on * smoothstep(0.12, 0.0, x) * smoothstep(0.0, 0.5, y) * smoothstep(1.0, 0.86, y);
}

/** The futuristic look: the inlaid seams carry current, and a scan reads the scene by its depth. */
vec3 upgrade(vec3 col, sampler2D map, vec2 at, vec2 uv, vec2 q, float n, float cold, float rain) {
  // Current running through the seams, and the light they spill (a low mip is a free blur).
  float along = q.x * 1.6 + q.y * 1.1 + noise(q * 3.0) * 0.5;
  float pulse = pow(0.5 + 0.5 * sin(along * 11.0 - uTime * 2.4), 14.0);
  col += (RUNE * 1.5 + col * 0.8) * cold * pulse;
  vec3 soft = texture2D(map, at, 4.5).rgb;
  col += RUNE * max(min(soft.g, soft.b) - soft.r - 0.012, 0.0) * 1.5;

  // The scan travels from the background toward the viewer, drawing a fine grid where it passes.
  float front = fract(uTime / 9.0) * 1.9 - 0.3;
  float gap = front - n;
  float lead = exp(-abs(gap) * 55.0), trail = smoothstep(0.24, 0.0, gap) * step(0.0, gap);
  vec2 grid = abs(fract(q * vec2(PIC, 1.0) * 46.0) - 0.5);
  float wire = smoothstep(0.44, 0.5, max(grid.x, grid.y));
  col += RUNE * (lead * 0.1 + trail * wire * 0.22) * (0.3 + min(dot(col, vec3(2.2)), 1.2));

  col += vec3(0.2, 0.42, 0.42) * rain * (drops(uv, 90.0, 2.3) * 0.16 + drops(uv + 0.37, 46.0, 3.1) * 0.12);
  return col;
}

/** One scene: the camera advances by depth, near things grow faster than far ones. */
vec3 scene(sampler2D map, sampler2D depth, vec2 uv, vec2 focus, vec2 span, float subject, float dolly, float zoom, float storm, float rain) {
  vec2 p = cover(uv, subject);
  p = focus + (p - focus) / zoom;
  vec2 q = p;
  float n = 0.0;
  for (int i = 0; i < 6; i++) {
    n = texture2D(depth, q).r;
    q = focus + (p - focus) * (1.0 - dolly * n) - uMouse * (n - 0.35) * 0.022;
  }
  // The picture is still: its own lights are what moves.
  vec2 inFile = vec2(1.0 / span.y, 1.0), from = vec2(span.x, 0.0);
  vec3 base = texture2D(map, (q - from) * inFile).rgb;
  float warm = smoothstep(0.12, 0.5, base.r - base.b) * smoothstep(0.2, 0.7, base.r);
  q += warm * 0.0028 * (vec2(noise(q * vec2(70.0, 45.0) - vec2(0.0, uTime * 3.4)), noise(q * 52.0 - vec2(5.0, uTime * 2.6))) - 0.5);
  float cold = smoothstep(0.02, 0.3, min(base.g, base.b) - base.r);
  q += cold * (1.0 - n) * 0.006 * (vec2(noise(q * 9.0 + uTime * 0.22), noise(q * 8.0 - uTime * 0.19)) - 0.5);
  vec3 col = texture2D(map, (q - from) * inFile, -0.6).rgb;

  float flicker = noise(vec2(uTime * 5.0, floor(q.x * 9.0))) * 0.65 + noise(vec2(uTime * 13.0, q.x * 4.0)) * 0.35;
  col *= 1.0 + warm * (flicker - 0.42) * 0.75;
  float wave = noise(vec2(q.x * 5.0 - uTime * 0.5, q.y * 4.0 + uTime * 0.28));
  col += col * cold * (wave * 1.3 - 0.3) + RUNE * cold * cold * wave * 0.35;
  // Lightning: the bolts jump, then the whole stone answers.
  col += storm * uFlash * (cold * vec3(0.5, 1.2, 1.1) + col * 1.1 + RUNE * 0.05 * (1.0 - n));

  // Haze drifts in front of what is far.
  float fog = fbm(q * vec2(3.4, 4.6) + vec2(uTime * 0.035, uTime * 0.01));
  col += (vec3(0.018, 0.05, 0.052) + col * 0.12) * smoothstep(0.42, 0.9, fog) * (1.0 - n) * 0.85;
  if (uCyber > 0.5) col = upgrade(col, map, (q - from) * inFile, uv, q, n, cold, rain);
  return col;
}

vec3 sceneA(vec2 uv) { return uHasA < 0.5 ? night(uv) : scene(uMapA, uDepthA, uv, uFocusA, uSpanA, uSubjectA, uDollyA, uZoomA, uStormA, uRainA); }
vec3 sceneB(vec2 uv) { return uHasB < 0.5 ? night(uv) : scene(uMapB, uDepthB, uv, uFocusB, uSpanB, uSubjectB, uDollyB, uZoomB, uStormB, uRainB); }

/** Shards of basalt: distance to the nearest seam, and the shard's own centre. */
vec4 shards(vec2 x) {
  vec2 n = floor(x), f = fract(x), mr = vec2(0.0), mg = vec2(0.0);
  float md = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)), r = g + hash2(n + g) - f;
    float d = dot(r, r);
    if (d < md) { md = d; mr = r; mg = g; }
  }
  md = 8.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec2 g = mg + vec2(float(i), float(j)), r = g + hash2(n + g) - f;
    if (dot(mr - r, mr - r) > 0.00001) md = min(md, dot(0.5 * (mr + r), normalize(r - mr)));
  }
  return vec4(md, n + mg + hash2(n + mg), hash(n + mg + 3.3));
}

void main() {
  float a = uRes.x / uRes.y;
  vec3 col;
  if (uCut <= 0.0) col = sceneA(vUv);
  else if (uCut >= 1.0) col = sceneB(vUv);
  else {
    vec2 sp = vUv * vec2(a, 1.0) * (a > 1.0 ? 4.2 : 6.0);
    sp += (fbm(sp * 1.7) - 0.5) * 0.35;
    vec4 s = shards(sp);
    vec2 centre = s.yz / (a > 1.0 ? 4.2 : 6.0);
    // It breaks from the middle of the picture outward.
    vec2 from = vec2(a > 1.0 ? a * 0.66 : a * 0.5, 0.52);
    float order = length(centre - from) / length(vec2(a * 0.75, 0.62)) * 0.62 + s.w * 0.2;
    float t = clamp((uCut * 1.45 - order) / 0.42, 0.0, 1.0);
    float crack = smoothstep(order - 0.26, order + 0.05, uCut * 1.45);
    // Each shard tips and slides toward the viewer as it lets go.
    vec2 rel = vUv * vec2(a, 1.0) - centre;
    float ease = t * t * (3.0 - 2.0 * t);
    vec2 tilt = (vec2(hash(s.yz), hash(s.zy + 4.0)) - 0.5) * 0.12 * sin(ease * 3.14159);
    vec2 uv = vUv + (tilt - rel * 0.3 * sin(ease * 3.14159)) / vec2(a, 1.0);
    if (uCyber > 0.5) {
      // The change also tears like a bad signal: bands slip sideways and settle.
      float tick = floor(uTime * 14.0), band = floor(vUv.y * 34.0);
      float slip = step(0.74, hash(vec2(band, tick))) * (hash(vec2(tick, band + 5.0)) - 0.5);
      uv.x += slip * 0.16 * sin(uCut * 3.14159);
    }
    float face = dot(normalize(vec3(tilt * 9.0, 1.0)), normalize(vec3(-0.45, 0.6, 0.65)));
    if (ease < 0.5) col = sceneA(uv); else col = sceneB(uv);
    col *= mix(1.0, 0.35 + face * 1.05, sin(ease * 3.14159));
    // The seam glows: the same light that runs inside the runes.
    float live = crack * (1.0 - smoothstep(0.72, 1.0, t));
    float seam = 1.0 - smoothstep(0.0, 0.012 + 0.012 * live, s.x);
    float groove = 1.0 - smoothstep(0.0, 0.05, s.x);
    col = mix(col, vec3(0.002, 0.006, 0.007), groove * live * 0.75);
    col += RUNE * live * (exp(-s.x * 22.0) * 0.16 + seam * 1.1) * (0.25 + 1.2 * pow(noise(sp * 2.4 + uTime * 0.8), 2.0));
  }

  // Legibility: the copy always sits on the left (desktop) or the bottom (portrait).
  float side = a > 1.0 ? smoothstep(0.7, 0.22, vUv.x) : smoothstep(0.8, 0.5, vUv.y);
  col = mix(col, NIGHT, side * uVeil);
  col = mix(col, NIGHT, smoothstep(0.2, 0.0, vUv.y) * 0.55 + smoothstep(0.86, 1.0, vUv.y) * 0.45);
  col += (hash(vUv * uRes + fract(uTime)) - 0.5) * 0.006;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

/**
 * Odin. uForm 0 to 1: runes scattered in the night gather and land, and where they
 * land the sculpture turns to stone. uLeave 0 to 1: it breaks back into runes.
 */
export const RUNES_VERT = /* glsl */ `
attribute vec3 aNormal;
attribute vec3 aColor;
attribute vec4 aSeed;
uniform float uForm, uLeave, uTime, uSize, uTurn;
uniform vec2 uMouse;
varying vec3 vColor;
varying float vAlpha, vGlyph;

mat3 turnY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }

void main() {
  // Every rune has its own moment: the hood and face settle first, the mantle last.
  float low = clamp(0.5 - position.y, 0.0, 1.0) * 0.3;
  float f = clamp((uForm - aSeed.x * 0.33 - low) / 0.33, 0.0, 1.0);
  f = 1.0 - pow(1.0 - f, 3.0);
  mat3 R = turnY(uTurn);
  vec3 nrm = R * normalize(aNormal);
  vec3 body = R * (position * 2.0) + nrm * 0.008;

  float ang = aSeed.y * 6.2831 + uTime * 0.05 + (1.0 - f) * 2.4;
  vec3 far = vec3(cos(ang) * (1.4 + aSeed.z * 2.6), (aSeed.w - 0.5) * 4.6, sin(ang) * (1.2 + aSeed.z * 2.4));
  vec3 p = mix(far, body, f);
  p.y += (1.0 - f) * f * 1.2 * (aSeed.z - 0.3);

  // Leaving: the sculpture opens toward the camera and the runes pass by the viewer.
  float l = clamp((uLeave - aSeed.x * 0.4) / 0.6, 0.0, 1.0);
  l *= l;
  p += (nrm * (0.5 + aSeed.y) + vec3((aSeed.z - 0.5) * 2.0, (aSeed.w - 0.5) * 2.0, 3.4)) * l;
  p.xy += uMouse * 0.05 * (1.0 + p.z);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec3 N = normalize(mat3(modelViewMatrix) * nrm), V = normalize(-mv.xyz);
  float facing = dot(N, V);
  float near = f * (1.0 - l);

  float key = max(dot(N, normalize(vec3(-0.55, 0.65, 0.6))), 0.0);
  float warm = smoothstep(0.04, 0.16, aColor.r - aColor.b);
  vec3 lit = mix(vec3(0.14, 0.24, 0.24), vec3(0.8, 0.42, 0.15), warm) * (0.12 + key) + vec3(0.02, 0.5, 0.42) * 0.14;
  vec3 loose = mix(vec3(0.03, 0.5, 0.42), vec3(0.7, 0.36, 0.13), step(0.72, aSeed.w)) * (0.25 + aSeed.y * 0.5);

  // Once the stone is there only a few runes stay lit on it, coming and going.
  float stone = smoothstep(0.5, 0.68, uForm - low) * (1.0 - smoothstep(0.0, 0.1, uLeave));
  float ember = step(0.992, aSeed.w) * smoothstep(0.2, 1.0, sin(uTime * 0.8 + aSeed.y * 60.0));
  vColor = mix(mix(loose, lit, near), vec3(0.05, 0.95, 0.8) * ember, stone);
  // Far from the body most runes are unseen: a swarm, not a wall.
  float crowd = step(mix(0.84, 0.0, smoothstep(0.4, 0.95, near)), aSeed.y);
  vAlpha = crowd * mix(1.0, smoothstep(0.0, 0.25, facing), near) * mix(1.0, step(0.3, ember), stone)
    * smoothstep(0.0, 0.14, uForm + f) * (1.0 - smoothstep(0.75, 1.0, l));
  vGlyph = floor(aSeed.z * 15.999);
  gl_PointSize = min(uSize * mix(1.35, 1.0, f) * (0.7 + aSeed.w * 0.6) / -mv.z, 44.0);
  gl_Position = vAlpha < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
}`;

export const RUNES_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uAtlas;
varying vec3 vColor;
varying float vAlpha, vGlyph;
void main() {
  vec2 cell = vec2(mod(vGlyph, 4.0), floor(vGlyph / 4.0));
  float ink = texture2D(uAtlas, (cell + gl_PointCoord) / 4.0).r;
  if (ink * vAlpha < 0.3) discard;
  gl_FragColor = vec4(vColor, 1.0);
  #include <colorspace_fragment>
}`;

export const STONE_VERT = /* glsl */ `
attribute vec4 aColor;   // rgb: baked albedo, a: cavity
attribute vec4 aRef;     // where this point sits in the reference picture, and how well it was seen
uniform float uTurn;
uniform vec2 uMouse;
varying vec3 vPos, vRaw, vN, vEye, vColor;
varying vec3 vRef;
varying float vCavity;
void main() {
  float c = cos(uTurn), s = sin(uTurn);
  mat3 R = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
  vPos = position;
  vRaw = normal;
  vec3 p = R * (position * 2.0);
  p.xy += uMouse * 0.05 * (1.0 + p.z);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vN = mat3(modelViewMatrix) * (R * normal);
  vEye = -mv.xyz;
  vColor = aColor.rgb * aColor.rgb;   // close enough to linear
  vRef = vec3(aRef.x, 1.0 - aRef.y, aRef.z);
  vCavity = aColor.a;
  gl_Position = projectionMatrix * mv;
}`;

export const STONE_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uRefMap, uStone, uLight;
uniform float uForm, uLeave, uTime, uCyber;
varying vec3 vPos, vRaw, vN, vEye, vColor;
varying vec3 vRef;
varying float vCavity;
float ggx(vec3 N, vec3 L, vec3 V, float r) {
  float h = max(dot(N, normalize(L + V)), 0.0), a = r * r * r * r;
  float d = h * h * (a - 1.0) + 1.0;
  return a / (3.1416 * d * d) * max(dot(N, L), 0.0);
}
void main() {
  // Basalt from three sides: the parts the picture never saw.
  vec3 w = pow(abs(normalize(vRaw)), vec3(4.0));
  w /= w.x + w.y + w.z;
  vec3 at = vPos * 1.9;
  vec3 rock = texture2D(uStone, at.zy).rgb * w.x + texture2D(uStone, at.xz).rgb * w.y + texture2D(uStone, at.xy).rgb * w.z;
  float grain = clamp((dot(rock, vec3(0.333)) - 0.03) * 9.0, 0.0, 1.0);

  float here = uForm - clamp(0.5 - vPos.y, 0.0, 1.0) * 0.3 - 0.42 - grain * 0.24;
  float gone = grain * 0.24 + 0.05 - uLeave * 1.2;
  float edge = min(here, gone);

  vec3 seen = texture2D(uRefMap, vRef.xy, -0.5).rgb;
  float fine = smoothstep(0.05, 0.55, vRef.z);
  float tint = smoothstep(0.02, 0.09, vColor.r - vColor.b);
  vec3 far = mix(rock * (0.55 + vColor * 4.0), vec3(0.3, 0.13, 0.045) * (0.6 + grain), tint);
  vec3 albedo = mix(far, seen, fine);
  albedo *= mix(vec3(0.86, 0.98, 1.04), vec3(1.0), tint);   // night light on grey stone
  float bronze = mix(tint, smoothstep(0.035, 0.16, seen.r - seen.b) * smoothstep(0.1, 0.3, seen.r), fine);
  float eye = smoothstep(0.1, 0.3, min(seen.g, seen.b) - seen.r) * fine * smoothstep(0.1, 0.0, length(vPos.xy - vec2(-0.0746, 0.2623)) - 0.03);

  // Relief read from the picture itself, so chisel marks and hammering catch the light.
  vec3 N = normalize(vN), V = normalize(vEye);
  if (!gl_FrontFacing) N = -N;
  vec3 form = N;
  float height = mix(dot(rock, vec3(0.333)) * 0.008, sqrt(dot(texture2D(uRefMap, vRef.xy, 1.4).rgb, vec3(0.333)) + 0.002) * 0.007, fine);
  vec3 dx = dFdx(-vEye), dy = dFdy(-vEye);
  vec3 r1 = cross(dy, N), r2 = cross(N, dx);
  float det = dot(dx, r1);
  vec3 slope = sign(det) * (dFdx(height) * r1 + dFdy(height) * r2);
  N = normalize(abs(det) * N - slope * 0.9);
  if (edge < 0.0) discard;

  float rough = mix(0.6, 0.36, bronze);
  float open = mix(mix(0.25, 1.0, smoothstep(0.15, 0.75, vCavity)), mix(0.75, 1.0, vCavity), fine);
  vec3 key = normalize(vec3(-0.62, 0.55, 0.62)), rim = normalize(vec3(0.85, 0.3, -0.45)), low = normalize(vec3(0.15, -0.9, 0.5));
  vec3 warm = vec3(1.0, 0.86, 0.7) * 2.05, cold = vec3(0.06, 1.0, 0.82) * 2.4, fire = vec3(1.0, 0.42, 0.12) * 0.8;
  float wrap = max((dot(N, key) + 0.15) / 1.15, 0.0);
  vec3 col = albedo * (vec3(0.28, 0.35, 0.37) * (0.7 + 0.3 * N.y) + warm * wrap + fire * max(dot(N, low), 0.0)) * open;
  vec3 spec = mix(vec3(0.03), albedo * 1.3, bronze);
  col += spec * warm * min(ggx(N, key, V, rough), 3.0) * 0.75 * open;
  float back = 1.0 - max(dot(form, V), 0.0);
  col += cold * (albedo * 0.9 * max(dot(form, rim), 0.0) + 0.11 * pow(back, 3.0) * smoothstep(0.0, 0.7, dot(form, rim))) * mix(0.5, 1.0, open);
  col += seen * eye * (2.6 + 0.8 * sin(uTime * 1.7));
  if (uCyber > 0.5) {
    // The seams inlaid in the sculpture carry current, and a scan line goes up it now and then.
    float seam = texture2D(uLight, vRef.xy).r * smoothstep(0.02, 0.4, vRef.z);
    float pulse = pow(0.5 + 0.5 * sin(vPos.y * 26.0 + vPos.x * 9.0 - uTime * 2.6), 8.0);
    // It replaces the lit metal instead of adding to it: over bright bronze a sum turns white.
    col = mix(col, vec3(0.02, 0.62, 0.5) * (0.75 + 1.1 * pulse), min(seam * 1.15, 0.94));
    float scan = fract(uTime / 6.0) * 1.8 - 0.9 - vPos.y;
    col += vec3(0.028, 0.65, 0.53) * (exp(-abs(scan) * 90.0) * 0.5 + step(0.0, scan) * smoothstep(0.16, 0.0, scan) * step(0.72, fract(vPos.y * 90.0)) * 0.14);
  }
  col += vec3(0.028, 0.65, 0.53) * smoothstep(0.045, 0.0, edge) * 2.4 * step(edge, 0.045);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

/** Embers and ash: they stream past as the page moves. */
export const EMBERS_VERT = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime, uTravel, uSize;
varying float vHeat, vAlpha;
void main() {
  float z = fract(aSeed.z + uTravel * (0.35 + aSeed.w * 0.4) + uTime * 0.006);
  vec3 p = vec3((aSeed.x - 0.5) * 9.0, (fract(aSeed.y + uTime * (0.008 + aSeed.w * 0.018)) - 0.5) * 6.0, -7.0 + z * 10.0);
  p.x += sin(uTime * 0.5 + aSeed.w * 40.0) * 0.14;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vHeat = aSeed.w;
  vAlpha = smoothstep(0.0, 0.3, z) * smoothstep(1.0, 0.82, z) * (0.35 + 0.65 * sin(uTime * 2.0 + aSeed.x * 50.0) * 0.5 + 0.3);
  gl_PointSize = min(uSize * (0.4 + aSeed.w) / max(-mv.z, 0.2), 22.0);
  gl_Position = projectionMatrix * mv;
}`;

export const EMBERS_FRAG = /* glsl */ `
precision mediump float;
varying float vHeat, vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  vec3 c = vHeat > 0.78 ? vec3(0.05, 0.8, 0.65) : vec3(1.0, 0.42, 0.1);
  gl_FragColor = vec4(c * a * a * vAlpha * 0.8, 1.0);
}`;
