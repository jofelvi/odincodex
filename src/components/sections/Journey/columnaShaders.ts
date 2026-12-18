/** Shaders of proposal B: the rune column, the glass sheets and the night behind them. */

const NOISE = /* glsl */ `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
const vec3 NIGHT = vec3(0.0044, 0.0103, 0.0116);
const vec3 RUNE = vec3(0.028, 0.65, 0.53);
`;

export const COLUMN_VERT = /* glsl */ `
attribute float aTone;
varying vec3 vWorld, vN;
varying vec2 vUv;
flat varying float vTone;   // flat: the hashes below need the exact same value on every pixel
void main() {
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vN = normalize(normal);   // prisms are only stretched upright, so the normal stands
  vUv = uv;
  vTone = aTone;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const COLUMN_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uAtlas, uStone, uBraid;
uniform float uTime, uPulse;
varying vec3 vWorld, vN;
varying vec2 vUv;
flat varying float vTone;   // flat: the hashes below need the exact same value on every pixel
const float FACE = 0.415;   // width of a prism's side
${NOISE}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vWorld);
  float side = step(abs(N.y), 0.5);
  float face = vUv.x * 6.0, line = floor(face), x = (fract(face) - 0.5) * FACE;   // x in world units
  vec2 at = side > 0.5 ? vec2(x + line * 1.37 + vTone * 9.0, vWorld.y) : vWorld.xz + vTone * 5.0;
  // Continuous coordinates for the filtering: fract() would cut lines between faces.
  vec2 gx = dFdx(vWorld.xy) , gy = dFdy(vWorld.xy);
  vec2 fx = vec2(dFdx(vUv.x) * 6.0 * FACE, gx.y), fy = vec2(dFdy(vUv.x) * 6.0 * FACE, gy.y);
  if (side < 0.5) { fx = dFdx(vWorld.xz); fy = dFdy(vWorld.xz); }
  vec3 rock = textureGrad(uStone, at * 0.62, fx * 0.62, fy * 0.62).rgb;
  float big = noise(at * vec2(2.1, 1.1)) * 0.6 + noise(at * 5.3) * 0.4;
  vec3 albedo = rock * (0.45 + big * 0.75) * (0.75 + vTone * 0.5);
  float metal = 0.0;

  // Some sides carry the braid of the hall's pillars, let into the stone.
  float pick = hash(vec2(line, vTone * 57.0));
  float strip = 0.135;
  if (side > 0.5 && pick < 0.42) {
    vec2 b = vec2(x / (2.0 * strip) + 0.5, vWorld.y / (2.0 * strip * 8.1) + vTone);
    vec3 forged = textureGrad(uBraid, b, vec2(fx.x / (2.0 * strip), fx.y / (2.0 * strip * 8.1)), vec2(fy.x / (2.0 * strip), fy.y / (2.0 * strip * 8.1))).rgb;
    float aa = abs(fx.x) + abs(fy.x) + 0.0008;
    float inside = smoothstep(strip + aa, strip - aa, abs(x));
    float isBronze = smoothstep(0.02, 0.1, forged.r - forged.b);
    metal = inside * isBronze;
    albedo = mix(albedo, forged * 1.15, inside);
    albedo *= 1.0 - 0.6 * smoothstep(0.016, 0.0, abs(abs(x) - strip - 0.008));   // the groove around it
  }

  // The others, one line of carved runes; the light climbs through them.
  float ink = 0.0, glow = 0.0;
  float cellH = 0.34;
  if (side > 0.5 && pick > 0.62) {
    float rowY = vWorld.y / cellH + vTone * 7.0, row = floor(rowY);
    vec2 c = vec2(x / 0.27 + 0.5, 1.0 - fract(rowY));
    float id = floor(hash(vec2(line + vTone * 31.0, row)) * 16.0);
    vec2 in01 = step(vec2(0.02), c) * step(c, vec2(0.98));
    vec2 ux = vec2(fx.x / 0.27, -fx.y / cellH) / 4.0, uy = vec2(fy.x / 0.27, -fy.y / cellH) / 4.0;
    ink = textureGrad(uAtlas, (vec2(mod(id, 4.0), floor(id / 4.0)) + clamp(c, 0.03, 0.97)) / 4.0, ux, uy).r * in01.x * in01.y;
    glow = pow(0.5 + 0.5 * sin(vWorld.y * 0.9 - uTime * 1.1 + vTone * 6.0), 4.0);
    albedo *= 1.0 - ink * 0.75;
  }

  // Worn corners. The textures bring their own relief, already lit.
  float corner = side * smoothstep(0.03, 0.0, FACE * 0.5 - abs(x) + (big - 0.5) * 0.02);
  albedo *= 1.0 + corner * 0.9;

  // The lights travel with the viewer: warm key from the left, rune light from behind.
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), V));
  vec3 key = normalize(V * 0.62 - right * 0.85 + vec3(0.0, 0.45, 0.0));
  vec3 rim = normalize(-V * 0.3 + right + vec3(0.0, 0.2, 0.0));
  float lit = max(dot(N, key), 0.0);
  vec3 warm = vec3(1.0, 0.84, 0.66) * 2.1;
  vec3 col = albedo * (vec3(0.16, 0.2, 0.21) + warm * lit);
  float h = max(dot(N, normalize(key + V)), 0.0);
  col += mix(vec3(0.02), albedo * 1.4, metal) * warm * pow(h, mix(18.0, 46.0, metal)) * mix(0.6, 1.5, metal) * lit;
  col += vec3(0.02, 0.5, 0.42) * max(dot(normalize(vN), rim), 0.0) * (albedo * 2.2 + 0.006);
  // Prisms darken where they meet, and each one is lit from below by the next sheet.
  col *= mix(0.55, 1.0, smoothstep(0.0, 0.5, dot(normalize(vN), V))) ;
  col += RUNE * ink * (0.035 + glow * 1.25 + uPulse * 0.6);
  col += RUNE * glow * 0.02 * step(0.62, pick) * side * smoothstep(0.2, 0.0, abs(x));

  float far = smoothstep(8.0, 15.0, distance(cameraPosition, vWorld));
  gl_FragColor = vec4(mix(col, NIGHT, far), 1.0);
  #include <colorspace_fragment>
}`;

export const PANEL_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld, vN, vT;
uniform float uBend;
void main() {
  // The sheet wraps around the column.
  float a = position.x * uBend;
  vec4 w = modelMatrix * vec4(sin(a) / uBend, position.y, (cos(a) - 1.0) / uBend, 1.0);
  vWorld = w.xyz;
  vUv = uv;
  vN = normalize(mat3(modelMatrix) * vec3(sin(a), 0.0, cos(a)));
  vT = normalize(mat3(modelMatrix) * vec3(cos(a), 0.0, -sin(a)));
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const PANEL_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uMap, uDepth;
uniform vec2 uFocus, uSize;
uniform float uHas, uHasDepth, uActive, uDolly, uTime, uFlash, uOpen, uCrop, uSubject;
varying vec2 vUv;
varying vec3 vWorld, vN, vT;
${NOISE}
float box(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
/** The picture seen through the glass: it has depth, so it shifts with the viewer. */
vec2 view(vec2 uv, vec2 shift) {
  if (uHasDepth < 0.5) return uv;
  vec2 p = vec2(clamp(uSubject - uCrop * 0.5, 0.0, 1.0 - uCrop) + uv.x * uCrop, uv.y);
  p = uFocus + (p - uFocus) / 1.2;
  vec2 q = p;
  for (int i = 0; i < 5; i++) {
    float n = texture2D(uDepth, q).r;
    q = uFocus + (p - uFocus) * (1.0 - uDolly * n) + shift * (n - 0.35);
  }
  return q;
}
void main() {
  vec3 V = normalize(cameraPosition - vWorld), N = normalize(vN);
  float front = step(0.0, dot(V, N));
  N *= front * 2.0 - 1.0;
  vec2 p = (vUv - 0.5) * uSize;
  float d = box(p, uSize * 0.5, 0.1);
  if (d > 0.0) discard;
  // A sheet opens from the middle, with a broken edge.
  float open = uOpen * 1.5 - length(p / uSize) * 0.9 - noise(p * 5.0) * 0.35;
  if (open < 0.0) discard;

  float lip = smoothstep(-0.13, 0.0, d);   // the glass bevel
  vec2 grad = normalize(vec2(
    box(p + vec2(0.01, 0.0), uSize * 0.5, 0.1) - d,
    box(p + vec2(0.0, 0.01), uSize * 0.5, 0.1) - d) + 1e-5);
  float across = dot(V, normalize(vT));
  vec3 col = vec3(0.006, 0.014, 0.016);
  if (uHas > 0.5) {
    float split = 0.001 + lip * 0.006;
    vec2 q = view(vUv - grad * lip * lip * 0.04, vec2(across, V.y) * -0.08);
    col = vec3(texture2D(uMap, q + grad * split, -0.5).r, texture2D(uMap, q, -0.5).g, texture2D(uMap, q - grad * split, -0.5).b);
    // Video frames arrive still sRGB-encoded; three only decodes them in its own materials.
    if (uHasDepth < 0.5) col = pow(col, vec3(2.2));
    if (uHasDepth > 0.5) {
      float cold = smoothstep(0.02, 0.3, min(col.g, col.b) - col.r);
      float warm = smoothstep(0.12, 0.5, col.r - col.b) * smoothstep(0.2, 0.7, col.r);
      col *= 1.0 + warm * (noise(vec2(uTime * 6.0, floor(q.x * 9.0))) - 0.45) * 0.6;
      col += col * cold * (noise(q * 5.0 + uTime * 0.4) - 0.2) + uFlash * cold * vec3(0.4, 1.0, 0.9);
    }
  }
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  // The reflection slides across the sheet as the camera goes round.
  float sheen = smoothstep(0.16, 0.0, abs(fract(vUv.x * 0.55 - vUv.y * 0.3 + across * 1.1 + 0.2) - 0.5));
  col *= mix(0.22, 1.0, uActive) * mix(0.35, 1.0, front);
  col += vec3(0.35, 0.6, 0.58) * sheen * (0.018 + lip * 0.16);
  vec3 trim = mix(vec3(0.52, 0.26, 0.09), vec3(0.05, 0.75, 0.62), smoothstep(-0.3, 0.7, grad.x - grad.y * 0.4));
  col += trim * (smoothstep(-0.022, -0.004, d) * 0.85 + lip * 0.1) * (0.35 + 0.65 * uActive);
  col += vec3(0.03, 0.22, 0.2) * fres * 0.5;
  col += RUNE * smoothstep(0.07, 0.0, open) * 2.0 * (1.0 - step(0.999, uOpen));
  float far = smoothstep(6.5, 13.0, distance(cameraPosition, vWorld));
  gl_FragColor = vec4(mix(col, NIGHT, far), 1.0);
  #include <colorspace_fragment>
}`;

export const SKY_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

export const SKY_FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uPos;
varying vec2 vUv;
${NOISE}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; }
  return v;
}
void main() {
  float a = uRes.x / uRes.y;
  vec2 p = (vUv - vec2(a > 1.0 ? 0.66 : 0.5, 0.55)) * vec2(a, 1.0);
  float fog = fbm(p * 1.7 + vec2(uPos * 0.21, -uPos * 0.3) + fbm(p * 2.3 - uTime * 0.02) * 0.8);
  vec3 col = NIGHT;
  col += vec3(0.01, 0.1, 0.09) * smoothstep(1.0, 0.0, length(p)) * smoothstep(0.25, 0.85, fog);
  col += vec3(0.14, 0.06, 0.02) * smoothstep(0.9, 0.0, length(p + vec2(-0.2, 0.55))) * fog * 0.5;
  col += (hash(vUv * uRes + fract(uTime)) - 0.5) * 0.004;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;
