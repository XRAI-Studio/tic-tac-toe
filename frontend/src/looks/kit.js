// The tools the board looks are built with.
//
// What keeps a look light:
//   - A shape that repeats (a length of bamboo, a bar, a leaf) is stored ONCE. Each copy is
//     only a place, a size and a colour, 72 bytes, and all the copies are drawn in one go.
//   - Everything that sways is moved by the graphics chip while it draws. Nothing is rebuilt
//     and nothing new is stored while it moves.
//
// Heights are measured from level 1 (y = 0) with the levels spread apart. The same shader
// closes the frame up when the levels are stacked.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const UP = V(0, 1, 0);
export const TAU = Math.PI * 2;
export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** The same "random" numbers every time, so a look never changes between visits. */
export function dice(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

/** Which parts get out of the way. Walls 1-4 face +z +x -z -x and sink to the floor when they
 *  are on the viewer's side; posts 5-8 stand between them; 9 is a lid, which draws back when
 *  seen from above; 10-13 are station rings; 14 is the floor, which opens when seen from below. */
export const PART = { fixed: 0, wall: 1, post: 5, lid: 9, ring: 10, floor: 14 };
export const WALLS = [V(0, 0, 1), V(1, 0, 0), V(0, 0, -1), V(-1, 0, 0)];
export const POSTS = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
export function partOpen(part, open) {
  if (part >= 1 && part <= 4) return open[part - 1];
  if (part >= 5 && part <= 8) return Math.min(open[part - 5], open[(part - 4) % 4]);
  return 0;
}

// ------------------------------------------------------------------ paint
const VERTEX = /* glsl */`
  attribute vec4 aC;    // the shape's own shading
  attribute vec4 aOut;  // xyz: smoothed direction for the ink line, w: how much this corner flutters
  attribute vec4 aW;    // part, flutter, phase, 1 = folds to the lid + 2 = keeps its shape when stacked
  #ifdef USE_INSTANCING
    attribute vec4 aTint;
  #endif
  uniform float uT, uLid, uUnder, uFloor, uBend, uTall, uSquash, uLine;
  uniform vec4 uOpen, uSway, uSpin;
  uniform vec3 uApex, uCam;
  varying vec3 vC, vN, vE, vP;

  float openOf(float i) {
    if (i < .5) return 0.;
    if (i < 1.5) return uOpen.x; if (i < 2.5) return uOpen.y;
    if (i < 3.5) return uOpen.z; if (i < 4.5) return uOpen.w;
    if (i < 5.5) return min(uOpen.x, uOpen.y); if (i < 6.5) return min(uOpen.y, uOpen.z);
    if (i < 7.5) return min(uOpen.z, uOpen.w); if (i < 8.5) return min(uOpen.w, uOpen.x);
    return 0.;
  }
  /** Heights between the lowest and highest level close up with them; what is above just moves down. */
  float stacked(float y) { return y <= 0. ? y : y < uTall ? y * uSquash : y - uTall * (1. - uSquash); }

  void main() {
    vec3 p = position, n = normal, o = aOut.xyz, mid = vec3(0.);
    vC = aC.rgb * 1.25;
    #ifdef USE_INSTANCING
      mat3 m = mat3(instanceMatrix);
      vec3 k = vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2]));
      mid = instanceMatrix[3].xyz;
      p = m * p + mid; n = m * (n / k); o = m * (o / k);
      vC *= aTint.rgb;
    #endif
    vC = pow(vC, vec3(2.2));
    float part = floor(aW.x + .5), ph = aW.z / 255. * 6.2832;
    bool toLid = mod(aW.w, 2.) > .5, rigid = aW.w > 1.5;
    p.y += rigid ? stacked(mid.y) - mid.y : stacked(p.y) - p.y;

    if (part > 13.5) {
      p = mix(p, vec3(mid.x, stacked(mid.y), mid.z), uUnder);
    } else if (part > 9.5) {
      float a = part < 10.5 ? uSpin.x : part < 11.5 ? uSpin.y : part < 12.5 ? uSpin.z : uSpin.w;
      mat2 r = mat2(cos(a), -sin(a), sin(a), cos(a));
      p.xz = r * p.xz; n.xz = r * n.xz; o.xz = r * o.xz;
      // A ring dips under the board on the viewer's side.
      float f = dot(normalize(p.xz), uCam.xz);
      p.y = mix(p.y, uFloor + (p.y - uFloor) * .04, smoothstep(-.05, .8, f));
    } else {
      float op = openOf(part);
      if (toLid) p = mix(p, uApex, max(op, uLid));
      else p.y = mix(p.y, uFloor + (p.y - uFloor) * .07, op);
    }
    #ifndef LAMP
      float amp = aW.y / 255. * aOut.w * .25;
      p += vec3(sin(uT * 1.5 + ph), .6 * sin(uT * 2.1 + ph * 1.7), cos(uT * 1.2 + ph)) * amp;
    #else
      vC *= 1. - aW.y / 255. * (.5 - .5 * sin(uT * 2. - ph));
    #endif
    float s = (p.y - uSway.y) * uSway.w;
    p.xz += uSway.xz * sign(s) * pow(abs(s), uBend);
    #ifdef INK
      p += normalize(o) * uLine;
    #endif
    vec4 world = modelMatrix * vec4(p, 1.);
    vN = mat3(modelMatrix) * n; vE = cameraPosition - world.xyz; vP = p;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const FRAGMENT = /* glsl */`
  uniform vec3 uSky, uGround, uSun, uRim, uFrom, uInk;
  uniform float uSolid, uWear;
  varying vec3 vC, vN, vE, vP;
  void main() {
    #ifdef INK
      gl_FragColor = vec4(uInk, uSolid);
    #elif defined(LAMP)
      gl_FragColor = vec4(vC, uSolid);
    #else
      // Flat steps of light in place of a smooth fade, which is what makes it a cartoon.
      vec3 n = normalize(vN);
      float l = dot(n, uFrom) * .5 + .5;
      float band = l < .25 ? .27 : l < .5 ? .55 : l < .75 ? .84 : 1.;
      vec3 c = vC * (1. - uWear * (.5 + .5 * sin(vP.y * 3.1 + vP.x * 2. + vP.z * 1.3)));
      c = c * (mix(uGround, uSky, n.y * .5 + .5) + uSun * band);
      c += uRim * smoothstep(.58, .82, 1. - abs(dot(n, normalize(vE))));
      gl_FragColor = vec4(c, uSolid);
    #endif
    #include <colorspace_fragment>
  }`;

const col = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);

/** The dials a look turns while it runs. One set is shared by all its parts. */
export function dials({ sky = "#ffffff", ground = "#888888", ambient = 0.5, sun = "#ffffff", power = 0.75, rim = "#222222", ink = "#111111", line = 0.022, wear = 0, bend = 1, floor = -1 } = {}) {
  return {
    uT: { value: 0 }, uLid: { value: 0 }, uUnder: { value: 0 }, uFloor: { value: floor }, uBend: { value: bend },
    uTall: { value: 0 }, uSquash: { value: 1 }, uLine: { value: line },
    uOpen: { value: new THREE.Vector4() }, uSway: { value: new THREE.Vector4() }, uSpin: { value: new THREE.Vector4() },
    uApex: { value: V(0, 0, 0) }, uCam: { value: V(0, 0, 1) }, uH: { value: 600 },
    uSky: { value: col(sky, ambient) }, uGround: { value: col(ground, ambient) }, uSun: { value: col(sun, power) },
    uRim: { value: col(rim) }, uInk: { value: col(ink) }, uFrom: { value: V(4, 9, 6).normalize() },
    uSolid: { value: 1 }, uWear: { value: wear },
  };
}

/** kind: "paint", "ink" (the dark line round things) or "lamp" (lights that pulse). */
export function paint(D, kind = "paint", opacity = 1) {
  return new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT,
    defines: kind === "ink" ? { INK: "" } : kind === "lamp" ? { LAMP: "" } : {},
    uniforms: opacity === 1 ? D : { ...D, uSolid: { value: opacity } },
    side: kind === "ink" ? THREE.BackSide : THREE.FrontSide,
    transparent: opacity < 1, depthWrite: opacity >= 1, toneMapped: false,
  });
}

// ------------------------------------------------------------------ shapes
/** Readies a shape: packs it small and adds its shading, its outline directions and its flutter.
 *  tone and weight may be numbers or (x, y, z) => number; color, for one-off shapes, a colour. */
function ready(source, { tone = 1, weight = 0, color = null, flat = false } = {}) {
  let g = source;
  if (flat && g.index) { g = g.toNonIndexed(); source.dispose(); }
  if (flat) g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, count = p.count;
  const sums = new Map();
  const key = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
  for (let i = 0; i < count; i++) {
    const s = sums.get(key(i)) || V(0, 0, 0);
    sums.set(key(i), s.add(V(n.getX(i), n.getY(i), n.getZ(i))));
  }
  const nor = new Int8Array(count * 4), out = new Int8Array(count * 4), shade = new Uint8Array(count * 4);
  const c = new THREE.Color(), of = (v, i) => (typeof v === "function" ? v(p.getX(i), p.getY(i), p.getZ(i)) : v);
  for (let i = 0; i < count; i++) {
    const s = sums.get(key(i)).clone().normalize(), t = of(tone, i) / 1.25;
    if (color) c.set(of(color, i)).convertLinearToSRGB(); else c.setRGB(1, 1, 1, THREE.LinearSRGBColorSpace);
    nor.set([n.getX(i) * 127, n.getY(i) * 127, n.getZ(i) * 127, 0], i * 4);
    out.set([s.x * 127, s.y * 127, s.z * 127, clamp01(of(weight, i)) * 127], i * 4);
    shade.set([clamp01(c.r * t) * 255, clamp01(c.g * t) * 255, clamp01(c.b * t) * 255, 255], i * 4);
  }
  const r = new THREE.BufferGeometry();
  r.setIndex(g.index || Array.from({ length: count }, (_, i) => i));
  r.setAttribute("position", p);
  r.setAttribute("normal", new THREE.BufferAttribute(nor, 4, true));
  r.setAttribute("aOut", new THREE.BufferAttribute(out, 4, true));
  r.setAttribute("aC", new THREE.BufferAttribute(shade, 4, true));
  return r;
}

/** A turned shape from a list of [height, radius, tone]; each step is its own crisp band. */
function turned(rings, sides) {
  const pos = [], nor = [], ton = [], index = [];
  for (let b = 0; b < rings.length - 1; b++) {
    const [y0, r0, t0] = rings[b], [y1, r1, t1] = rings[b + 1], len = Math.hypot(y1 - y0, r1 - r0) || 1;
    const ny = (r0 - r1) / len, nr = (y1 - y0) / len, at = pos.length / 3;
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * TAU, s = Math.sin(a), c = Math.cos(a);
      pos.push(s * r0, y0, c * r0, s * r1, y1, c * r1);
      nor.push(s * nr, ny, c * nr, s * nr, ny, c * nr); ton.push(t0, t1);
      if (i < sides) { const k = at + i * 2; index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(index);
  let i = 0;
  return ready(g, { tone: () => ton[i++] });
}

/** Every shape that repeats, one tall and one wide, resting on the origin or round it. */
const SHAPES = {
  // One length of bamboo: a dark joint, then a gentle waist. Poles are chains of these.
  cane: () => turned([[0, 1.24, 0.5], [0.07, 1.24, 0.5], [0.07, 1.02, 0.95], [0.5, 0.9, 1.06], [1, 1.04, 1]], 6),
  lash: () => turned([[-0.5, 0.94, 0.7], [-0.25, 1.14, 1.05], [0, 0.94, 0.7], [0.25, 1.14, 1.05], [0.5, 0.94, 0.7]], 7),
  rod: () => turned([[0, 1, 1], [1, 1, 1]], 6),
  spike: () => ready(new THREE.ConeGeometry(1, 1, 4, 1, true).translate(0, 0.5, 0), { flat: true }),
  box: () => ready(new THREE.BoxGeometry(1, 1, 1)),
  ball: () => ready(new THREE.IcosahedronGeometry(1, 1)),
  stud: () => ready(new THREE.OctahedronGeometry(1, 0), { flat: true }),
  pod: () => ready(new THREE.CapsuleGeometry(1, 2.4, 3, 9).rotateX(Math.PI / 2)),
  leaf: () => {
    const g = new THREE.OctahedronGeometry(1, 0), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { // widest a third of the way along, with a drooping tip
      const z = p.getZ(i), tip = z > 0.5;
      p.setXYZ(i, p.getX(i), p.getY(i) * 0.03 - (tip ? 0.16 : 0), ((z === 0 ? -0.35 : z) + 1) / 2);
    }
    return ready(g, { flat: true, tone: (x, y, z) => 0.85 + 0.35 * z, weight: (x, y, z) => z });
  },
};

const M = new THREE.Matrix4(), Q = new THREE.Quaternion();

/** Collects where every copy of every shape goes, then makes one drawing of each shape. */
export class Kit {
  constructor() { this.copies = new Map(); this.extra = []; }

  put(shape, matrix, { color = "#ffffff", part = 0, flutter = 0, phase = 0, toLid = false, rigid = false, lamp = false } = {}) {
    const key = lamp ? `${shape}:lamp` : shape;
    if (!this.copies.has(key)) this.copies.set(key, []);
    const c = new THREE.Color(color).convertLinearToSRGB();
    this.copies.get(key).push({
      m: matrix.clone(), t: [c.r * 255, c.g * 255, c.b * 255, 255],
      w: [part, clamp01(flutter) * 255, (((phase % 1) + 1) % 1) * 255, (toLid ? 1 : 0) + (rigid ? 2 : 0)],
    });
    return this;
  }

  /** A copy stretched from a to b, r thick. */
  span(shape, a, b, r, o) {
    const d = b.clone().sub(a), len = d.length();
    return this.put(shape, M.compose(a, Q.setFromUnitVectors(UP, d.normalize()), V(r, len, r)), o);
  }

  /** A copy at a place, turned and sized. Heights close up round its middle, so it keeps its shape. */
  at(shape, pos, size, o = {}, turn = [0, 0, 0]) {
    const s = Array.isArray(size) ? V(...size) : V(size, size, size);
    return this.put(shape, M.compose(pos, Q.setFromEuler(new THREE.Euler(...turn)), s), { rigid: true, ...o });
  }

  /** A bamboo pole. Its joints are real copies, so a longer pole is only more of the same. */
  cane(a, b, r, { color, seg = 0.62, roll = Math.random, ...o }) {
    const n = Math.max(1, Math.round(a.distanceTo(b) / seg));
    for (let i = 0; i < n; i++) {
      this.span("cane", a.clone().lerp(b, i / n), a.clone().lerp(b, (i + 1) / n), r, { color: tone(color, 0.9 + roll() * 0.2), ...o });
    }
    return this;
  }

  leaf(pos, dir, len, { color, wide = 0.12, flutter = 1, ...o }) {
    M.lookAt(dir, V(0, 0, 0), Math.abs(dir.y) > 0.95 ? V(1, 0, 0) : UP).scale(V(wide * len, len, len)).setPosition(pos);
    return this.put("leaf", M, { color, flutter: (flutter * len) / 1.2, rigid: true, ...o });
  }

  /** A shape used for this look alone (made once, copied like the rest). */
  own(name, geometry) { this.extra.push([name, geometry]); return this; }

  /** One drawing for each shape, and one for its ink line unless the shape is in `bare`. */
  build(D, { bare = [] } = {}) {
    const out = new THREE.Group(), made = new Map(this.extra);
    for (const [key, list] of this.copies) {
      const [shape, lamp] = key.split(":");
      if (!made.has(shape)) made.set(shape, SHAPES[shape]());
      const geo = borrow(made.get(shape));
      const n = list.length, tint = new Uint8Array(n * 4), w = new Uint8Array(n * 4);
      list.forEach((c, i) => { tint.set(c.t, i * 4); w.set(c.w, i * 4); });
      geo.setAttribute("aTint", new THREE.InstancedBufferAttribute(tint, 4, true));
      geo.setAttribute("aW", new THREE.InstancedBufferAttribute(w, 4));
      const main = new THREE.InstancedMesh(geo, paint(D, lamp || "paint"), n);
      list.forEach((c, i) => main.setMatrixAt(i, c.m));
      out.add(still(main));
      if (!lamp && !bare.includes(shape)) {
        const line = new THREE.InstancedMesh(geo, paint(D, "ink"), 0);
        line.instanceMatrix = main.instanceMatrix; line.count = n;
        out.add(still(line));
      }
    }
    return out;
  }

  /** The same copies melted into one shape, for a piece that is itself copied about the board. */
  melt() {
    const own = new Map(this.extra), parts = [];
    for (const [shape, list] of this.copies) {
      const unit = own.get(shape) || SHAPES[shape]();
      for (const { m, t, w } of list) {
        const g = unit.clone(), n = g.attributes.position.count;
        const pos = Float32Array.from(unit.attributes.position.array), nor = new Int8Array(n * 4), out = new Int8Array(n * 4), shade = new Uint8Array(n * 4), aw = new Uint8Array(n * 4);
        const fix = new THREE.Matrix3().getNormalMatrix(m), v = V(0, 0, 0), a = unit.attributes;
        for (let i = 0; i < n; i++) {
          v.fromBufferAttribute(a.position, i).applyMatrix4(m).toArray(pos, i * 3);
          v.fromBufferAttribute(a.normal, i).applyMatrix3(fix).normalize(); nor.set([v.x * 127, v.y * 127, v.z * 127, 0], i * 4);
          v.fromBufferAttribute(a.aOut, i).applyMatrix3(fix).normalize(); out.set([v.x * 127, v.y * 127, v.z * 127, a.aOut.array[i * 4 + 3]], i * 4);
          for (let k = 0; k < 3; k++) shade[i * 4 + k] = (a.aC.array[i * 4 + k] * t[k]) / 255;
          shade[i * 4 + 3] = 255; aw.set([0, w[1], w[2], 0], i * 4);
        }
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("normal", new THREE.BufferAttribute(nor, 4, true));
        g.setAttribute("aOut", new THREE.BufferAttribute(out, 4, true));
        g.setAttribute("aC", new THREE.BufferAttribute(shade, 4, true));
        g.setAttribute("aW", new THREE.BufferAttribute(aw, 4));
        parts.push(g);
      }
      unit.dispose();
    }
    const whole = mergeGeometries(parts); parts.forEach((p) => p.dispose());
    return whole;
  }
}

/** The same shape for another set of copies: its corners are shared, not stored again. */
function borrow(geometry) {
  const g = new THREE.BufferGeometry().setIndex(geometry.index);
  Object.entries(geometry.attributes).forEach(([name, a]) => g.setAttribute(name, a));
  return g;
}

/** Copies of one melted shape that are moved by hand each frame: lanterns, chimes, pieces. */
export class Herd {
  constructor(geometry, D, n, { ink: line = true, opacity = 1 } = {}) {
    const g = borrow(geometry);
    g.setAttribute("aTint", new THREE.InstancedBufferAttribute(new Uint8Array(n * 4).fill(255), 4, true));
    this.mesh = still(new THREE.InstancedMesh(g, paint(D, "paint", opacity), n));
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.group = new THREE.Group().add(this.mesh);
    if (line) {
      this.line = still(new THREE.InstancedMesh(g, paint(D, "ink"), 0));
      this.line.instanceMatrix = this.mesh.instanceMatrix;
      this.group.add(this.line);
    }
    this.count(n);
  }
  count(n) { [this.mesh, this.line].forEach((m) => { if (m) { m.count = n; m.visible = n > 0; } }); return this; }
  place(i, matrix) { this.mesh.setMatrixAt(i, matrix); }
  done() { this.mesh.instanceMatrix.needsUpdate = true; }
}

/** Never picked, and never skipped: the shader moves things the box test cannot know about. */
export function still(mesh) { mesh.raycast = () => {}; mesh.frustumCulled = false; return mesh; }

export function tone(color, k) {
  const c = new THREE.Color(color), h = {};
  c.getHSL(h);
  return c.setHSL(h.h, h.s, clamp01(h.l * k));
}

/** A one-off shape in a colour (or a colour for each place on it). */
export const shaped = (geometry, color, o) => ready(geometry, { color, ...o });

/** Soft round glows, all in one drawing. list: [{ at, color, size, phase, pulse, drift, power }] */
export function glows(list, D) {
  const pos = [], tint = [], data = [], c = new THREE.Color();
  list.forEach(({ at, color, size, phase = 0, pulse = 0, drift = 0, power = 1 }) => {
    pos.push(at.x, at.y, at.z); c.set(color); tint.push(c.r * power, c.g * power, c.b * power); data.push(size, phase, pulse, drift);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aC", new THREE.Float32BufferAttribute(tint, 3));
  g.setAttribute("aD", new THREE.Float32BufferAttribute(data, 4));
  const points = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { uT: D.uT, uH: D.uH }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: /* glsl */`
      attribute vec3 aC; attribute vec4 aD; uniform float uT, uH; varying vec3 vC;
      void main() {
        float ph = aD.y * 6.2832;
        vec3 p = position + aD.w * vec3(sin(uT * .5 + ph), sin(uT * .7 + ph * 2.), cos(uT * .4 + ph * 3.));
        vec4 eye = modelViewMatrix * vec4(p, 1.);
        vC = aC * (1. - aD.z * (.5 + .5 * sin(uT * 1.6 + ph * 5.)));
        gl_Position = projectionMatrix * eye;
        gl_PointSize = aD.x * uH * .5 * projectionMatrix[1][1] * length(modelMatrix[0].xyz) / -eye.z;
      }`,
    // Brightness goes into the alpha too, so that a glow adds light in a real room, not a dark square.
    fragmentShader: /* glsl */`
      varying vec3 vC;
      void main() {
        float d = length(gl_PointCoord - .5) * 2., a = max(0., 1. - d);
        vec3 c = vC * (a * a * .8 + smoothstep(.28, .1, d));
        float top = max(c.r, max(c.g, c.b));
        if (top < .004) discard;
        gl_FragColor = vec4(c / top, min(top, 1.));
        #include <colorspace_fragment>
      }`,
  }));
  points.renderOrder = 3;
  return still(points);
}

/** A painted surrounding, for the flat page only: in AR your own room is the background. */
export function surround(draw, W = 512, H = 256) {
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const x = canvas.getContext?.("2d");
  if (!x) return null;
  draw(x, W, H);
  const map = canvas.asTexture ? canvas.asTexture(THREE) : new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
  const ball = still(new THREE.Mesh(
    new THREE.SphereGeometry(60, 32, 18),
    new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false })
  ));
  ball.renderOrder = -10;
  return ball;
}
/** Draws something that may hang over the left or right edge, so the two edges meet. */
export function wrapped(W, x, r, draw) { draw(x); if (x < r) draw(x + W); if (x > W - r) draw(x - W); }

/** What a look holds in graphics memory, in bytes. */
export function weigh(object) {
  const seen = new Set();
  let shapes = 0, pictures = 0;
  const add = (a) => { if (a?.array && !seen.has(a.array)) { seen.add(a.array); shapes += a.array.byteLength; } };
  object.traverse((o) => {
    if (o.geometry) { Object.values(o.geometry.attributes).forEach(add); add(o.geometry.index); }
    add(o.instanceMatrix);
    const t = o.material?.map;
    if (t && !seen.has(t)) { seen.add(t); pictures += t.image.width * t.image.height * 4; }
  });
  return { shapes, pictures };
}
