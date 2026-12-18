import * as THREE from "three";
import { EMBERS_FRAG, EMBERS_VERT, RUNES_FRAG, RUNES_VERT, STONE_FRAG, STONE_VERT } from "./shaders";
import { depthPath, lookDir, scenePath, sceneSize, type Look, type SceneSize } from "./stops";

export interface Pointer {
  x: number;
  y: number;
}

/** What the component drives. */
export interface JourneyEngine {
  resize: (width: number, height: number) => void;
  /** pos: smoothed scroll in viewport heights. pointer: -1..1. Times in seconds. */
  render: (pos: number, pointer: Pointer, time: number, dt: number) => void;
  dispose: () => void;
}

export interface EngineOptions {
  canvas: HTMLCanvasElement;
  small: boolean;
  look: Look;
  /** Called once the first scene can be shown. */
  onReady: () => void;
}

export const ramp = (a: number, b: number, v: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
export const smooth = (t: number) => t * t * (3 - 2 * t);

export function createRenderer(canvas: HTMLCanvasElement, antialias: boolean): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias, alpha: false, powerPreference: "high-performance" });
  renderer.setClearColor(new THREE.Color("#0e1a1c"), 1);
  renderer.autoClear = false;
  return renderer;
}

/** Keeps the frame rate by lowering the resolution, never by dropping effects. */
export class AdaptiveRatio {
  private readonly max: number;
  private ratio: number;
  private slow = 0;
  private fast = 0;

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    small: boolean,
  ) {
    this.max = Math.min(window.devicePixelRatio || 1, 2);
    this.ratio = Math.min(this.max, small ? 1.75 : 1.5);
    renderer.setPixelRatio(this.ratio);
  }

  get value() {
    return this.ratio;
  }

  /** Returns true when the ratio changed and the sizes must be refreshed. */
  sample(dt: number): boolean {
    if (dt > 0.2) return false;
    this.slow = dt > 1 / 42 ? this.slow + 1 : Math.max(0, this.slow - 1);
    this.fast = dt < 1 / 56 ? this.fast + 1 : 0;
    let next = this.ratio;
    if (this.slow > 24) next = Math.max(0.75, this.ratio * 0.85);
    else if (this.fast > 240) next = Math.min(this.max, this.ratio * 1.12);
    if (next === this.ratio) return false;
    this.slow = 0;
    this.fast = 0;
    this.ratio = next;
    this.renderer.setPixelRatio(next);
    return true;
  }
}

/** Countdown of Thor's lightning: two quick flashes now and then, with a decay. */
export class Storm {
  flash = 0;
  private next = 1.2;

  advance(dt: number): number {
    this.flash *= Math.exp(-dt * 7);
    this.next -= dt;
    if (this.next <= 0) {
      this.flash = 1;
      this.next = Math.random() < 0.35 ? 0.14 : 1.6 + Math.random() * 2.6;
    }
    return this.flash;
  }
}

export interface SceneTextures {
  map: THREE.Texture;
  depth: THREE.Texture;
}

/** Loads each scene once, on demand, in the size this screen needs. */
export class SceneLibrary {
  private readonly loader = new THREE.TextureLoader();
  private readonly cache = new Map<string, { textures: SceneTextures | null }>();
  private current: SceneSize;

  /** portraitCrop: this proposal fills the screen, so upright phones get the tall crop. */
  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly portraitCrop: boolean,
    private readonly look: Look,
  ) {
    this.current = sceneSize(portraitCrop);
  }

  get size() {
    return this.current;
  }

  /** After a resize or a turn of the phone: pictures of another size are asked for again. */
  refresh() {
    const next = sceneSize(this.portraitCrop);
    if (next === this.current) return;
    this.current = next;
    this.dispose();
  }

  /** null while it is still downloading. */
  get(scene: string): SceneTextures | null {
    const hit = this.cache.get(scene);
    if (hit) return hit.textures;
    const entry: { textures: SceneTextures | null } = { textures: null };
    this.cache.set(scene, entry);
    Promise.all([this.loader.loadAsync(scenePath(scene, this.current, this.look)), this.loader.loadAsync(depthPath(scene))])
      .then(([map, depth]) => {
        map.colorSpace = THREE.SRGBColorSpace;
        // Mipmaps keep the fine engraving steady when the picture is larger than the screen.
        map.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
        depth.generateMipmaps = false;
        depth.minFilter = THREE.LinearFilter;
        if (this.cache.get(scene) !== entry) {
          map.dispose();
          depth.dispose();
          return;
        }
        entry.textures = { map, depth };
      })
      // The entry stays: a missing picture leaves that scene dark instead of retrying every frame.
      .catch(() => undefined);
    return null;
  }

  dispose() {
    for (const { textures } of this.cache.values()) {
      textures?.map.dispose();
      textures?.depth.dispose();
    }
    this.cache.clear();
  }
}

const ATLAS_RUNES = [..."ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛏᛒᛟᛞ"];

/** 4 x 4 sheet of Elder Futhark drawn with the site's own runic font. */
export function createRuneAtlas(): THREE.CanvasTexture {
  const cell = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = cell * 4;
  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;

  const draw = (family: string) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = ctx.strokeStyle = "#fff";
    ctx.lineWidth = 7;
    ctx.font = `${cell * 0.92}px ${family}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ATLAS_RUNES.forEach((rune, i) => {
      const x = (i % 4) * cell + cell / 2;
      const m = ctx.measureText(rune);
      const y = Math.floor(i / 4) * cell + cell / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      ctx.fillText(rune, x, y);
      ctx.strokeText(rune, x, y);
    });
    texture.needsUpdate = true;
  };

  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-runic").trim();
  const stack = `${family ? `${family}, ` : ""}"Segoe UI Historic", "Noto Sans Runic", serif`;
  draw(stack);
  if (family) {
    document.fonts
      .load(`48px ${family}`, ATLAS_RUNES.join(""))
      .then(() => draw(stack))
      .catch(() => undefined);
  }
  return texture;
}

export interface Odin {
  /** Runes and sculpture together; move and scale this. */
  group: THREE.Group;
  uniforms: Record<"uForm" | "uLeave" | "uTime" | "uSize" | "uTurn", THREE.IUniform<number>> & {
    uMouse: THREE.IUniform<THREE.Vector2>;
  };
  isLoaded: () => boolean;
  dispose: () => void;
}

/** Positions are stored as int16 over this half-extent (see scripts/viaje). */
const EXTENT = 0.55;
const align4 = (n: number) => Math.ceil(n / 4) * 4;

function unpackPositions(buffer: ArrayBuffer, offset: number, count: number): THREE.BufferAttribute {
  const raw = new Int16Array(buffer, offset, count * 3);
  return new THREE.BufferAttribute(Float32Array.from(raw, (v) => (v / 32767) * EXTENT), 3);
}

const fetchBuffer = (url: string, signal: AbortSignal) =>
  fetch(url, { signal }).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${url}: ${r.status}`))));

/** A picture used as a material: repeats, and stays sharp at a slant. */
export function loadMaterial(renderer: THREE.WebGLRenderer, file: string, wrapT: THREE.Wrapping = THREE.RepeatWrapping, dir = "/viaje") {
  const texture = new THREE.TextureLoader().load(`${dir}/${file}.webp`);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = wrapT;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return texture;
}

/**
 * Odin twice over the same pose: a cloud of runes (odin.bin, odin_runas.py) and the
 * sculpture they turn into (odin-malla.bin, odin_malla.py). loose: only the cloud, for
 * the swarm of proposal A, without downloading the sculpture.
 */
export function createOdin(renderer: THREE.WebGLRenderer, atlas: THREE.Texture, small: boolean, look: Look, loose = false): Odin {
  // The picture the model was made from carries the detail; basalt covers what it never saw.
  const picture = loose ? null : loadMaterial(renderer, "odin", THREE.RepeatWrapping, lookDir(look));
  const rock = loose ? null : loadMaterial(renderer, "piedra");
  // The inlaid seams of the futuristic look, as a light map.
  const light = look === "cyber" && !loose ? loadMaterial(renderer, "odin-luz", THREE.RepeatWrapping, lookDir(look)) : null;
  const uniforms: Odin["uniforms"] = {
    uForm: { value: 0 },
    uLeave: { value: 0 },
    uTime: { value: 0 },
    uSize: { value: 40 },
    uTurn: { value: 0 },
    uMouse: { value: new THREE.Vector2() },
  };
  const runes = new THREE.BufferGeometry();
  const stone = new THREE.BufferGeometry();
  const runeMaterial = new THREE.ShaderMaterial({
    vertexShader: RUNES_VERT,
    fragmentShader: RUNES_FRAG,
    uniforms: { ...uniforms, uAtlas: { value: atlas } },
  });
  const stoneMaterial = new THREE.ShaderMaterial({
    vertexShader: STONE_VERT,
    fragmentShader: STONE_FRAG,
    side: THREE.DoubleSide,
    uniforms: { ...uniforms, uRefMap: { value: picture }, uStone: { value: rock }, uLight: { value: light }, uCyber: { value: light ? 1 : 0 } },
  });
  const group = new THREE.Group();
  group.visible = false;
  const abort = new AbortController();
  let loaded = false;

  Promise.all([
    fetchBuffer("/viaje/odin.bin", abort.signal),
    loose ? null : fetchBuffer("/viaje/odin-malla.bin", abort.signal),
  ])
    .then(([cloud, mesh]) => {
      const total = cloud.byteLength / 12;
      const count = small ? Math.min(total, 18000) : total;
      runes.setAttribute("position", unpackPositions(cloud, 0, count));
      runes.setAttribute("aNormal", new THREE.BufferAttribute(new Int8Array(cloud, total * 6, count * 3), 3, true));
      runes.setAttribute("aColor", new THREE.BufferAttribute(new Uint8Array(cloud, total * 9, count * 3), 3, true));
      runes.setAttribute("aSeed", new THREE.BufferAttribute(Float32Array.from({ length: count * 4 }, Math.random), 4));

      const cloudPoints = new THREE.Points(runes, runeMaterial);
      cloudPoints.frustumCulled = false;
      group.add(cloudPoints);
      loaded = true;
      if (!mesh) return;

      const [vertices = 0, indices = 0] = new Uint32Array(mesh, 0, 2);
      const normals = 8 + align4(vertices * 6);
      const colors = normals + align4(vertices * 3);
      stone.setAttribute("position", unpackPositions(mesh, 8, vertices));
      stone.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(mesh, normals, vertices * 3), 3, true));
      stone.setAttribute("aColor", new THREE.BufferAttribute(new Uint8Array(mesh, colors, vertices * 4), 4, true));
      const refs = colors + vertices * 4;
      stone.setAttribute("aRef", new THREE.BufferAttribute(new Uint16Array(mesh, refs, vertices * 4), 4, true));
      stone.setIndex(new THREE.BufferAttribute(new Uint16Array(mesh, refs + vertices * 8, indices), 1));

      const sculpture = new THREE.Mesh(stone, stoneMaterial);
      sculpture.frustumCulled = false;
      group.add(sculpture);
    })
    .catch(() => undefined);

  return {
    group,
    uniforms,
    isLoaded: () => loaded,
    dispose: () => {
      abort.abort();
      runes.dispose();
      stone.dispose();
      runeMaterial.dispose();
      stoneMaterial.dispose();
      picture?.dispose();
      light?.dispose();
      rock?.dispose();
    },
  };
}

export interface Embers {
  points: THREE.Points;
  uniforms: Record<"uTime" | "uTravel" | "uSize", THREE.IUniform<number>>;
  dispose: () => void;
}

export function createEmbers(small: boolean): Embers {
  const count = small ? 120 : 320;
  const uniforms: Embers["uniforms"] = { uTime: { value: 0 }, uTravel: { value: 0 }, uSize: { value: 20 } };
  const seed = new Float32Array(count * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
  const material = new THREE.ShaderMaterial({
    vertexShader: EMBERS_VERT,
    fragmentShader: EMBERS_FRAG,
    uniforms,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return {
    points,
    uniforms,
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}
