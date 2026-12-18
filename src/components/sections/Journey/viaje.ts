import * as THREE from "three";
import { STAGE_FRAG, STAGE_VERT } from "./shaders";
import {
  AdaptiveRatio,
  SceneLibrary,
  Storm,
  createEmbers,
  createRenderer,
  createRuneAtlas,
  createOdin,
  ramp,
  smooth,
  type EngineOptions,
  type JourneyEngine,
} from "./shared";
import { CUT, STARTS, STOPS, TOTAL_LENGTH, sceneSpan, type Stop } from "./stops";

/** Entering this stop, a swarm of runes flies past the viewer. */
const SWARM = STOPS.findIndex((s) => s.id === "odin");

const num = (value: number): THREE.IUniform<number> => ({ value });
const vec = (): THREE.IUniform<THREE.Vector2> => ({ value: new THREE.Vector2() });

/** One of the two scenes the stage shader can hold while the stone breaks. */
function createSlot(blank: THREE.Texture) {
  return {
    map: { value: blank },
    depth: { value: blank },
    has: num(0),
    focus: vec(),
    span: { value: new THREE.Vector2(0, 1) },
    subject: num(0.5),
    dolly: num(0),
    zoom: num(1),
    storm: num(0),
    rain: num(0),
  };
}

/**
 * One continuous full-screen world. Scroll walks the
 * camera into each picture by its depth, the stone fractures into the next scene,
 * and a swarm of runes flies past between the hall and the first stop.
 */
export function createViaje({ canvas, small, look, onReady }: EngineOptions): JourneyEngine {
  const renderer = createRenderer(canvas, true);
  const ratio = new AdaptiveRatio(renderer, small);
  const library = new SceneLibrary(renderer, true, look);
  const storm = new Storm();
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  blank.needsUpdate = true;

  const a = createSlot(blank);
  const b = createSlot(blank);
  const u = { uRes: vec(), uMouse: vec(), uTime: num(0), uCut: num(0), uFlash: num(0), uVeil: num(look === "cyber" ? 0.91 : 0.86), uCyber: num(look === "cyber" ? 1 : 0) };
  const material = new THREE.ShaderMaterial({
    vertexShader: STAGE_VERT,
    fragmentShader: STAGE_FRAG,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ...u,
      uMapA: a.map, uDepthA: a.depth, uHasA: a.has, uFocusA: a.focus, uSpanA: a.span,
      uSubjectA: a.subject, uDollyA: a.dolly, uZoomA: a.zoom, uStormA: a.storm, uRainA: a.rain,
      uMapB: b.map, uDepthB: b.depth, uHasB: b.has, uFocusB: b.focus, uSpanB: b.span,
      uSubjectB: b.subject, uDollyB: b.dolly, uZoomB: b.zoom, uStormB: b.storm, uRainB: b.rain,
    },
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const stage = new THREE.Scene();
  stage.add(quad);
  const stageCamera = new THREE.Camera();

  const world = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 40);
  camera.position.z = 5;
  const atlas = createRuneAtlas();
  const odin = createOdin(renderer, atlas, small, look, true);
  const embers = createEmbers(small);
  world.add(odin.group, embers.points);

  let width = 1;
  let height = 1;
  let ready = false;

  const refresh = () => {
    renderer.setSize(width, height, false);
    u.uRes.value.set(width, height);
    const px = height * ratio.value;
    odin.uniforms.uSize.value = px * (width > height ? 0.054 : 0.046);
    embers.uniforms.uSize.value = px * 0.018;
  };

  const textures = (stop: Stop | undefined) => (stop ? library.get(stop.scene) : null);

  const fill = (slot: typeof a, index: number, pos: number) => {
    const stop = STOPS[index];
    if (!stop) return;
    const start = STARTS[index] ?? 0;
    const last = index === STOPS.length - 1;
    const end = last ? TOTAL_LENGTH - 1 : start + stop.length;
    const tex = textures(stop);
    const travel = ramp(index === 0 ? 0 : start - CUT, last ? end : end + CUT, pos);
    const entering = index === 0 ? 0 : 1 - smooth(ramp(start - CUT, start + 0.7, pos));
    const leaving = last ? 0 : ramp(end - 0.6, end + CUT, pos);
    slot.has.value = tex ? 1 : 0;
    slot.map.value = tex?.map ?? blank;
    slot.depth.value = tex?.depth ?? blank;
    slot.focus.value.set(stop.focus[0], 1 - stop.focus[1]);
    slot.subject.value = stop.subject;
    slot.span.value.set(...sceneSpan(stop.subject, library.size));
    slot.dolly.value = stop.dolly * travel;
    slot.zoom.value = 1.035 + entering * 0.16 + leaving * leaving * 0.5;
    slot.storm.value = stop.storm ? 1 : 0;
    slot.rain.value = stop.indoors ? 0 : 1;
  };

  return {
    resize(w, h) {
      width = w;
      height = h;
      library.refresh();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const wide = w > h;
      odin.group.position.set(wide ? Math.min(1.05, camera.aspect * 0.56) : 0, wide ? -0.02 : 0.52, 0);
      odin.group.scale.setScalar(wide ? 1.22 : 0.78);
      refresh();
    },
    render(pos, pointer, time, dt) {
      if (ratio.sample(dt)) refresh();
      let current = 0;
      STARTS.forEach((start, i) => {
        if (pos >= start - CUT) current = i;
      });
      const boundary = STARTS[current] ?? 0;
      const cutting = current > 0 && pos < boundary + CUT;

      fill(a, cutting ? current - 1 : current, pos);
      if (cutting) fill(b, current, pos);
      // The next two scenes are asked for ahead of time.
      textures(STOPS[current + 1]);
      textures(STOPS[current + 2]);

      u.uCut.value = cutting ? ramp(boundary - CUT, boundary + CUT, pos) : 0;
      u.uTime.value = time;
      u.uFlash.value = storm.advance(dt);
      u.uMouse.value.set(pointer.x, pointer.y);

      const start = STARTS[SWARM] ?? 0;
      const r = odin.uniforms;
      r.uForm.value = 0.13 * ramp(start - CUT - 0.3, start - CUT, pos);
      r.uLeave.value = ramp(start - CUT, start + 0.3, pos);
      r.uTurn.value = 0;
      r.uTime.value = time;
      r.uMouse.value.set(pointer.x, pointer.y);
      odin.group.visible = odin.isLoaded() && r.uForm.value > 0 && r.uLeave.value < 1;
      embers.uniforms.uTime.value = time;
      embers.uniforms.uTravel.value = pos * 0.32;

      renderer.clear();
      renderer.render(stage, stageCamera);
      renderer.render(world, camera);
      if (!ready && a.has.value === 1) {
        ready = true;
        onReady();
      }
    },
    dispose() {
      library.dispose();
      odin.dispose();
      embers.dispose();
      atlas.dispose();
      blank.dispose();
      quad.geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
