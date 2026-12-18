import * as THREE from "three";
import { COLUMN_FRAG, COLUMN_VERT, PANEL_FRAG, PANEL_VERT, SKY_FRAG, SKY_VERT } from "./columnaShaders";
import {
  AdaptiveRatio,
  SceneLibrary,
  Storm,
  createEmbers,
  createRenderer,
  createRuneAtlas,
  loadMaterial,
  createOdin,
  ramp,
  smooth,
  type EngineOptions,
  type JourneyEngine,
} from "./shared";
import { STARTS, STOPS, TOTAL_LENGTH, clipPath, type Stop } from "./stops";

/** Sheets begin after the hero and Odin, which happen at the top of the column. */
const FIRST = 2;
const STEP_ANGLE = 1.25;
const STEP_Y = 2.75;
const RADIUS = 3.1;
const PANEL = { w: 3.7, h: 3.7 / 1.7684 };
const CLIP = { w: 1.5, h: (1.5 * 9) / 16 };
/** Sheets are narrower than the pictures, cropped around the subject. */
const CROP = { wide: 0.82, portrait: 0.62 };
const BEND = 0.22;
/** Circumradius of each basalt prism. */
const PRISM = 0.43;

const num = (value: number): THREE.IUniform<number> => ({ value });

function createSheet(size: { w: number; h: number }, blank: THREE.Texture) {
  const uniforms = {
    uMap: { value: blank },
    uDepth: { value: blank },
    uHas: num(0),
    uHasDepth: num(0),
    uFocus: { value: new THREE.Vector2(0.5, 0.5) },
    uSize: { value: new THREE.Vector2(size.w, size.h) },
    uActive: num(0),
    uDolly: num(0),
    uTime: num(0),
    uFlash: num(0),
    uOpen: num(0),
    uCrop: num(1),
    uSubject: num(0.5),
    uBend: num(BEND),
  };
  const geometry = new THREE.PlaneGeometry(size.w, size.h, 48, 1);
  const material = new THREE.ShaderMaterial({
    vertexShader: PANEL_VERT,
    fragmentShader: PANEL_FRAG,
    side: THREE.DoubleSide,
    uniforms,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return {
    mesh,
    uniforms,
    place(angle: number, radius: number, y: number) {
      mesh.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
      mesh.rotation.y = angle;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
type Sheet = ReturnType<typeof createSheet>;

/** A system's own presentation clip, muted, playing only while its sheet is in front. */
class Clip {
  readonly sheet: Sheet;
  private video: HTMLVideoElement | null = null;
  private texture: THREE.VideoTexture | null = null;

  constructor(
    private readonly src: string,
    blank: THREE.Texture,
  ) {
    this.sheet = createSheet(CLIP, blank);
    this.sheet.uniforms.uActive.value = 1;
  }

  play(on: boolean) {
    if (on && !this.video) this.load();
    const video = this.video;
    if (!video) return;
    if (on && video.paused) video.play().catch(() => undefined);
    else if (!on && !video.paused) video.pause();
  }

  private load() {
    const video = document.createElement("video");
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.src = this.src;
    const texture = new THREE.VideoTexture(video);
    texture.colorSpace = THREE.SRGBColorSpace;
    video.addEventListener("playing", () => {
      this.sheet.uniforms.uMap.value = texture;
      this.sheet.uniforms.uHas.value = 1;
    });
    this.video = video;
    this.texture = texture;
  }

  dispose() {
    this.sheet.dispose();
    this.texture?.dispose();
    if (!this.video) return;
    this.video.pause();
    this.video.removeAttribute("src");
    this.video.load();
  }
}

interface Station {
  stop: Stop;
  start: number;
  sheet: Sheet;
  clip: Clip | null;
  angle: number;
  y: number;
}

/** A bundle of hexagonal basalt prisms, broken at different heights on top. */
function createColumn(renderer: THREE.WebGLRenderer, atlas: THREE.Texture, bottom: number) {
  const rock = loadMaterial(renderer, "piedra");
  // The braid is cut from a pillar of the hall; mirrored, it goes on without a seam.
  const braid = loadMaterial(renderer, "trenza", THREE.MirroredRepeatWrapping);
  const prisms: { x: number; z: number; top: number }[] = [];
  for (let q = -2; q <= 2; q++) {
    for (let r = -2; r <= 2; r++) {
      const ring = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
      if (ring > 2) continue;
      const broken = ((q * 7 + r * 13 + 40) % 5) * 0.14;
      prisms.push({ x: PRISM * Math.sqrt(3) * (q + r / 2), z: PRISM * 1.5 * r, top: -1.12 - ring * (0.2 + broken) });
    }
  }
  const geometry = new THREE.CylinderGeometry(PRISM * 0.965, PRISM * 0.965, 1, 6, 1);
  geometry.setAttribute(
    "aTone",
    new THREE.InstancedBufferAttribute(Float32Array.from(prisms, (_, i) => ((i * 37) % 19) / 19), 1),
  );
  const uniforms = { uAtlas: { value: atlas }, uStone: { value: rock }, uBraid: { value: braid }, uTime: num(0), uPulse: num(0) };
  const material = new THREE.ShaderMaterial({ vertexShader: COLUMN_VERT, fragmentShader: COLUMN_FRAG, uniforms });
  const mesh = new THREE.InstancedMesh(geometry, material, prisms.length);
  mesh.frustumCulled = false;
  const matrix = new THREE.Matrix4();
  prisms.forEach(({ x, z, top }, i) => {
    matrix.makeScale(1, top - bottom, 1).setPosition(x, (top + bottom) / 2, z);
    mesh.setMatrixAt(i, matrix);
  });
  return {
    mesh,
    uniforms,
    dispose() {
      geometry.dispose();
      material.dispose();
      mesh.dispose();
      rock.dispose();
      braid.dispose();
    },
  };
}

/**
 * Proposal B, after Active Theory: a basalt column carved with runes, Odin on top,
 * and glass sheets hanging around it. Scroll takes the camera down the spiral and
 * stops in front of each one; every sheet is a window into that system's scene.
 */
export function createColumna({ canvas, small, look, onReady }: EngineOptions): JourneyEngine {
  const renderer = createRenderer(canvas, true);
  const ratio = new AdaptiveRatio(renderer, small);
  const library = new SceneLibrary(renderer, false, look);
  const storm = new Storm();
  const atlas = createRuneAtlas();
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  blank.needsUpdate = true;

  const skyUniforms = { uRes: { value: new THREE.Vector2() }, uTime: num(0), uPos: num(0) };
  const skyMaterial = new THREE.ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    uniforms: skyUniforms,
    depthTest: false,
    depthWrite: false,
  });
  const skyQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyMaterial);
  skyQuad.frustumCulled = false;
  const sky = new THREE.Scene();
  sky.add(skyQuad);
  const skyCamera = new THREE.Camera();

  const world = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  const stops = STOPS.slice(FIRST);
  const column = createColumn(renderer, atlas, -(stops.length * STEP_Y + 10));
  const odin = createOdin(renderer, atlas, small, look);
  const embers = createEmbers(small);
  world.add(column.mesh, odin.group, embers.points);

  const stations: Station[] = stops.map((stop, i) => {
    const sheet = createSheet(PANEL, blank);
    sheet.uniforms.uFocus.value.set(stop.focus[0], 1 - stop.focus[1]);
    sheet.uniforms.uSubject.value = stop.subject;
    const { id } = stop;
    const clip = small || id === "hero" || id === "odin" || id === "drakkar" ? null : new Clip(clipPath(id), blank);
    world.add(sheet.mesh);
    if (clip) world.add(clip.sheet.mesh);
    return { stop, start: STARTS[i + FIRST] ?? 0, sheet, clip, angle: (i + 1) * STEP_ANGLE, y: -(i + 1) * STEP_Y };
  });

  let width = 1;
  let height = 1;
  let wide = true;
  let ready = false;

  const refresh = () => {
    renderer.setSize(width, height, false);
    skyUniforms.uRes.value.set(width, height);
    const px = height * ratio.value;
    odin.uniforms.uSize.value = px * (wide ? 0.05 : 0.044);
    embers.uniforms.uSize.value = px * 0.018;
  };

  /** 0: at Odin; n: in front of sheet n. The camera rests there and glides between. */
  const along = (pos: number) => {
    for (let i = stations.length - 1; i >= 0; i--) {
      const from = (stations[i]?.start ?? 0) - 0.55;
      if (pos >= from) return i + smooth(ramp(from, from + 1, pos));
    }
    return 0;
  };

  return {
    resize(w, h) {
      width = w;
      height = h;
      wide = w > h;
      library.refresh();
      camera.aspect = w / h;
      // The spiral sits to the right of the copy (desktop) or above it (portrait).
      camera.setViewOffset(w, h, wide ? -w * 0.17 : 0, wide ? 0 : h * 0.17, w, h);
      for (const { sheet } of stations) {
        const crop = wide ? CROP.wide : CROP.portrait;
        const scale = wide ? Math.min(1, camera.aspect / 1.6) : 0.74;
        sheet.uniforms.uCrop.value = crop;
        sheet.uniforms.uSize.value.set(PANEL.w * crop, PANEL.h);
        sheet.mesh.scale.set(scale * crop, scale, scale * crop);
      }
      refresh();
    },
    render(pos, pointer, time, dt) {
      if (ratio.sample(dt)) refresh();
      const odinStart = STARTS[1] ?? 0;
      const at = along(pos);
      const onSpiral = Math.min(1, at);
      const intro = smooth(ramp(0, odinStart, pos));
      // At Odin's stop the camera pulls back and the whole spiral shows below him.
      const back = smooth(ramp(odinStart - 0.5, odinStart + 1, pos)) * (1 - onSpiral);

      // While it rests in front of a sheet the camera still slides past it a little.
      const here = STOPS.findLastIndex((_, i) => pos >= (STARTS[i] ?? 0));
      const slide = (ramp(0, STOPS[here]?.length ?? 1, pos - (STARTS[here] ?? 0)) - 0.5) * 0.12 * (here < FIRST ? 0 : 1);
      const settled = 1 - Math.abs(((at + 0.5) % 1) - 0.5) * 2;
      const angle = at * STEP_ANGLE - (wide ? 0.1 : -0.02) - 0.2 * intro * (1 - onSpiral) + slide * settled + pointer.x * 0.07;
      const y = -at * STEP_Y;
      const distance = THREE.MathUtils.lerp(4.9 + intro * 0.5 + back * 3.6, wide ? 8.9 : 8.6, onSpiral);
      camera.position.set(
        Math.sin(angle) * distance,
        y + 0.05 + back * 1.1 + pointer.y * 0.18 + 0.3 * onSpiral,
        Math.cos(angle) * distance,
      );
      camera.lookAt(0, y - back * 1.25, 0);

      const flash = storm.advance(dt);
      let pulse = 0;
      stations.forEach(({ stop, start, sheet, clip, angle: home, y: level }, i) => {
        if (!stop.scene) return;
        const away = at - (i + 1);
        const near = smooth(Math.max(0, 1 - Math.abs(away)));
        const wanted = pos > odinStart - 0.3 && Math.abs(away) < 3.4;
        const tex = wanted ? library.get(stop.scene) : null;
        const u = sheet.uniforms;
        if (tex) {
          u.uMap.value = tex.map;
          u.uDepth.value = tex.depth;
          u.uHas.value = u.uHasDepth.value = 1;
        }
        u.uOpen.value += ((tex ? 1 : 0) - u.uOpen.value) * (1 - Math.exp(-dt * 2.2));
        if (tex && u.uOpen.value > 0.995) u.uOpen.value = 1;
        sheet.mesh.visible = u.uOpen.value > 0.02;

        const bob = Math.sin(time * 0.6 + i * 1.7) * 0.04;
        sheet.place(home + 0.02, RADIUS + near * 0.25, level + bob);
        u.uActive.value = near * 0.82 + 0.18;
        u.uDolly.value = stop.dolly * ramp(start - 0.3, Math.min(start + stop.length, TOTAL_LENGTH - 1), pos);
        u.uTime.value = time;
        u.uFlash.value = stop.storm ? flash : 0;
        if (stop.storm) pulse = flash * near;

        if (clip) {
          const end = start + stop.length;
          // Upright, the copy takes the place where the clip would hang.
          const show = !wide ? 0 : smooth(ramp(start + 0.35, start + 0.95, pos)) * (1 - smooth(ramp(end - 0.5, end - 0.1, pos)));
          const c = clip.sheet.uniforms;
          clip.play(show > 0.02);
          c.uOpen.value = show;
          c.uTime.value = time;
          clip.sheet.mesh.visible = show > 0.01 && c.uHas.value === 1;
          // On squarer screens it tucks in so the edge never cuts it.
          const tuck = 0.16 * ramp(1.7, 1.3, camera.aspect);
          clip.sheet.place(home + 0.12 - tuck + (1 - show) * 0.6, RADIUS + 0.95, level - 0.82 - bob * 1.4);
          clip.sheet.mesh.rotation.y = home - 0.05;
        }
      });

      column.uniforms.uTime.value = time;
      column.uniforms.uPulse.value = pulse;
      skyUniforms.uTime.value = time;
      skyUniforms.uPos.value = at;

      const r = odin.uniforms;
      r.uForm.value = odin.isLoaded() ? Math.min(1, r.uForm.value + dt * 0.36) : 0;
      r.uTurn.value = angle - 0.14 - 0.12 * intro + Math.sin(time * 0.35) * 0.05;
      r.uTime.value = time;
      odin.group.visible = odin.isLoaded() && at < 1.6;
      embers.points.position.copy(camera.position);
      embers.points.quaternion.copy(camera.quaternion);
      embers.points.translateZ(-5);
      embers.uniforms.uTime.value = time;
      embers.uniforms.uTravel.value = pos * 0.22;

      renderer.clear();
      renderer.render(sky, skyCamera);
      renderer.render(world, camera);
      if (!ready) {
        ready = true;
        onReady();
      }
    },
    dispose() {
      for (const { sheet, clip } of stations) {
        sheet.dispose();
        clip?.dispose();
      }
      column.dispose();
      skyQuad.geometry.dispose();
      skyMaterial.dispose();
      library.dispose();
      odin.dispose();
      embers.dispose();
      atlas.dispose();
      blank.dispose();
      renderer.dispose();
    },
  };
}
