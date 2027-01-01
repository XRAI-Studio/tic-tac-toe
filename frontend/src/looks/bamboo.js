// A garden frame of lashed bamboo. Star: two bundles of green cane bound with blue cord.
// Orb: leaves and twigs wound into a ball. Pyramid: three canes round a green tent.
import * as THREE from "three";
import {
  Herd, Kit, PART, POSTS, TAU, V, WALLS, dials, dice, glows, mix, partOpen, shaped, smooth, surround, tone, wrapped,
} from "./kit";

const OLD = "#a8763a", THIN = "#7d5a2e", ROPE = "#ead9ae";
const GREENS = ["#3f9b3c", "#5cb848", "#2f7d3a", "#86cf56"];

function pieces() {
  const roll = dice(3);
  const star = new Kit();
  [1, -1].forEach((s) => [-0.1, 0.1].forEach((o) => {
    const dir = V(s, 0, 1).normalize(), side = V(dir.z, 0, -dir.x).multiplyScalar(o), y = s > 0 ? 0.17 : 0.37;
    const end = (k) => dir.clone().multiplyScalar(k * 0.64 - o * 0.5).add(side).setY(y);
    star.cane(end(-1), end(1), 0.09, { color: "#c6e05a", seg: 0.64, roll });
  }));
  [1, -1].forEach((s) => star.at("lash", V(0, 0.27, 0), [0.25, 0.3, 0.21], { color: "#2B4FFF" }, [Math.PI / 2, 0, s * Math.PI / 4]));
  star.leaf(V(0.3, 0.46, -0.3), V(0.6, 0.5, -0.6).normalize(), 0.3, { color: GREENS[1], phase: 0.2 });
  star.leaf(V(0.3, 0.46, -0.3), V(0.9, 0.4, -0.1).normalize(), 0.26, { color: GREENS[3], phase: 0.6 });

  const orb = new Kit(), C = V(0, 0.46, 0);
  orb.own("core", shaped(new THREE.IcosahedronGeometry(0.34, 0), "#1f5a2c", { flat: true })).at("core", C, 1);
  for (let i = 0; i < 32; i++) { // leaves lie along the surface, like a wrapped parcel
    const y = 1 - (2 * (i + 0.5)) / 32, a = i * 2.39996, r = Math.sqrt(1 - y * y), n = V(Math.cos(a) * r, y, Math.sin(a) * r);
    const t = n.clone().cross(V(Math.sin(i * 1.7), 0.6, Math.cos(i * 1.7))).normalize();
    orb.leaf(C.clone().addScaledVector(n, 0.34).addScaledVector(t, -0.2), t.addScaledVector(n, 0.22).normalize(), 0.48,
      { color: ["#6fcf4a", "#4fae3f", "#9be05c", "#3a9440"][i % 4], wide: 0.3, flutter: 0.4, phase: roll() });
  }
  orb.own("cord", shaped(new THREE.TorusGeometry(0.43, 0.045, 3, 14), "#ffffff"));
  orb.at("cord", C, 1, { color: "#FF1744" }, [Math.PI / 2 + 0.45, 0, 0.27]);
  orb.at("cord", C, [0.95, 0.95, 0.6], { color: "#8a5a2b" }, [0.5, 1.1, 0]);
  [[0.3, 0.9, 0.3], [-0.5, 0.7, 0.5], [0.7, 0.5, -0.5], [0, 0.8, -0.6], [0.5, 0.3, 0.8], [-0.8, 0.4, -0.2]].forEach((d) =>
    orb.at("stud", C.clone().addScaledVector(V(...d).normalize(), 0.45), 0.08, { color: "#FF1744" }));

  const pyramid = new Kit();
  pyramid.at("spike", V(0, 0.02, 0), [0.4, 0.66, 0.4], { color: "#00E676" }, [0, Math.PI / 4, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    pyramid.cane(V(Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5), V(-Math.sin(a) * 0.09, 0.88, -Math.cos(a) * 0.09), 0.055, { color: "#d8b25f", seg: 0.46, roll });
  }
  pyramid.at("lash", V(0, 0.74, 0), [0.12, 0.14, 0.12], { color: "#00E676" });
  return [star, orb, pyramid].map((k) => k.melt());
}

export function bamboo({ half, tall, levels, step, tints, room }) {
  const roll = dice(7), F = half + 0.93, Y0 = -0.9, YT = tall + 1.4;
  const D = dials({ sky: "#f4ffe0", ground: "#5a6b3a", ambient: 0.56, sun: "#fff0c4", power: 0.74, rim: "#31402a", ink: "#22160a", line: 0.022, bend: 1.6, floor: Y0 });
  const kit = new Kit(), floor = { part: PART.floor };

  // Floor: a raft of poles on two runners.
  const planks = Math.round((2 * F + 0.2) / 0.38);
  for (let i = 0; i <= planks; i++) {
    const z = mix(-F - 0.1, F + 0.1, i / planks), slip = (roll() - 0.5) * 0.3;
    kit.cane(V(-F - 0.3 + slip, Y0, z), V(F + 0.3 + slip, Y0, z), 0.17, { color: i % 3 ? "#5c4226" : "#6b4c2b", seg: 1.6, roll, ...floor });
  }
  [-0.65, 0.65].forEach((k) => kit.cane(V(k * F, Y0 - 0.24, -F - 0.25), V(k * F, Y0 - 0.24, F + 0.25), 0.13, { color: THIN, seg: 1.5, roll, ...floor }));

  WALLS.forEach((d, w) => {
    const part = PART.wall + w, side = V(d.z, 0, -d.x), along = [0, 0, 0];
    if (d.z) along[2] = Math.PI / 2; else along[0] = Math.PI / 2;
    const at = (s, y, off = 0) => side.clone().multiplyScalar(s).addScaledVector(d, F + off).setY(y);
    levels.forEach((h, l) => { // a rail at each level's height, tied in that level's colour
      const y = h - 0.1;
      kit.cane(at(-F - 0.28, y), at(F + 0.28, y), 0.085, { color: OLD, part, seg: 0.9, roll });
      [-F, F].forEach((s) => kit.at("lash", at(s, y), [0.2, 0.26, 0.2], { color: tints[l], part }, along));
      [-step / 2, step / 2].forEach((s) => kit.at("lash", at(s, y), [0.12, 0.15, 0.12], { color: tints[l], part }, along));
    });
    // A roof beam with upturned ends, like a garden gate.
    kit.cane(at(-F - 0.55, YT), at(F + 0.55, YT), 0.13, { color: OLD, part, seg: 0.75, roll });
    [-1, 1].forEach((s) => {
      kit.cane(at(s * (F + 0.5), YT), at(s * (F + 1), YT + 0.34), 0.12, { color: OLD, part, seg: 0.3, roll });
      kit.at("lash", at(s * F, YT), [0.21, 0.28, 0.21], { color: ROPE, part }, along);
    });
    kit.cane(at(-F - 0.15, YT - 0.42), at(F + 0.15, YT - 0.42), 0.075, { color: THIN, part, seg: 0.95, roll });
    // A loose diamond lattice, cut to the wall.
    const lo = Y0 + 0.3, hi = YT - 0.42, H = hi - lo;
    [1, -1].forEach((s) => [-2, -1, 0, 1, 2].forEach((k) => {
      const mid = (k * F * 2) / 3, reach = H / 2.5, a = Math.max(-F, mid - reach), b = Math.min(F, mid + reach);
      if (b - a > 0.4) kit.span("rod", at(a, lo + H / 2 + s * (a - mid) * 1.25, 0.07 * s), at(b, lo + H / 2 + s * (b - mid) * 1.25, 0.07 * s), 0.036, { color: tone(THIN, 0.72 + 0.1 * s), part });
    }));
  });

  POSTS.forEach(([sx, sz], p) => { // corner poles, with live shoots growing round them
    const part = PART.post + p, x = sx * F, z = sz * F;
    kit.cane(V(x, Y0, z), V(x, YT + 0.5, z), 0.15, { color: OLD, part, roll });
    for (let k = 0; k < 3; k++) {
      const foot = V(x + sx * (0.25 + roll() * 0.35), Y0, z + sz * (0.25 + roll() * 0.35));
      const tip = foot.clone().add(V(sx * 0.45, 0, sz * 0.45)).setY(tall * 0.8 + roll() * 3.2);
      kit.cane(foot, tip, 0.06, { color: GREENS[k % 2], part, seg: 0.85, roll });
      for (let j = 0; j < 8; j++) {
        const on = foot.clone().lerp(tip, 0.35 + 0.65 * (j / 7)), a = roll() * TAU;
        for (let m = -1; m <= 1; m++) {
          kit.leaf(on, V(Math.cos(a + m * 0.6) + sx * 0.5, 0.25 - roll() * 0.5, Math.sin(a + m * 0.6) + sz * 0.5).normalize(), 0.6 + roll() * 0.45, { color: GREENS[Math.floor(roll() * 4)], part, phase: roll() });
        }
      }
    }
  });
  for (let i = 0; i < 26; i++) { // ferns round the foot, low enough to stay on every side
    const a = (i / 26) * TAU, out = (F + 0.3 + roll() * 0.3) * Math.min(1.25, 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))));
    for (let m = 0; m < 4; m++) {
      const b = a + (m - 1.5) * 0.7;
      kit.leaf(V(Math.cos(a) * out, Y0 - 0.1, Math.sin(a) * out), V(Math.cos(b), 0.75, Math.sin(b)).normalize(), 0.5 + roll() * 0.3, { color: GREENS[Math.floor(roll() * 4)], phase: roll(), wide: 0.15 });
    }
  }
  const frame = kit.build(D, { bare: ["lash", "rod"] });

  // What drifts: leaves coming down, two butterflies, fireflies, wind chimes.
  const P = dials({ ...LIGHT, rim: "#31402a", ink: "#22160a", line: 0.014 });
  const FALL = 12, leaves = new Herd(new Kit().leaf(V(0, 0, -0.16), V(0, 0, 1), 0.34, { color: "#a9dc62", wide: 0.2, flutter: 0 }).melt(), P, FALL, { ink: false });
  const wings = new Herd(shapedWing(), P, 4, { ink: false });
  const chime = new Kit();
  chime.span("rod", V(0, -0.5, 0), V(0, 0, 0), 0.012, { color: ROPE });
  chime.at("lash", V(0, -0.5, 0), [0.2, 0.08, 0.2], { color: "#5d3b1c" });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU, x = Math.cos(a) * 0.15, z = Math.sin(a) * 0.15;
    chime.span("rod", V(x, -1.1 - i * 0.09, z), V(x, -0.54, z), 0.045, { color: i % 2 ? "#d9b063" : "#b98a43" });
  }
  const chimes = new Herd(chime.melt(), P, 4);
  const seeds = Array.from({ length: FALL }, () => [roll(), roll(), roll(), roll()]);
  const flies = glows(Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * TAU, r = F + 0.35 + roll() * 0.9;
    return { at: V(Math.cos(a) * r, Y0 + 0.3 + roll() * roll() * 5, Math.sin(a) * r), color: "#e8ff7a", size: 0.28, phase: roll(), pulse: 1, drift: 0.3 };
  }), D);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), at = V(0, 0, 0), size = V(1, 1, 1);
  return {
    dials: [D, P], pieces: pieces(), frame,
    life: [leaves.group, wings.group, chimes.group, flies],
    surround: room ? null : surround(grove),
    tick({ t, yaw, open, top }) {
      D.uSway.value.set(Math.sin(t * 0.8) * 0.15, Y0, Math.sin(t * 0.55 + 1) * 0.1, 1 / (YT - Y0));
      seeds.forEach((s, i) => { // only behind and beside the board, never in front of a square
        const k = (t * (0.045 + s[0] * 0.03) + s[1]) % 1, a = yaw + Math.PI + (s[2] - 0.5) * 3.2, r = F + 0.55 + s[3] * 0.8;
        q.setFromEuler(e.set(Math.sin(t * 1.4 + i) * 0.9, t * 0.5 + i, Math.cos(t * 1.1 + i) * 0.7));
        at.set(Math.cos(a) * r + Math.sin(t * 0.9 + i) * 0.3, mix(top + 2, Y0, k), Math.sin(a) * r + Math.cos(t * 0.8 + i) * 0.3);
        leaves.place(i, m.compose(at, q, size.setScalar(smooth(0, 0.08, k) * smooth(1, 0.92, k))));
      });
      leaves.done();
      for (let b = 0; b < 2; b++) {
        const a = yaw + Math.PI + (b ? 0.95 : -0.9) + Math.sin(t * 0.35 + b * 2) * 0.35, flap = 0.25 + 0.75 * Math.abs(Math.sin(t * 5 + b));
        at.set(Math.cos(a) * (F + 0.9), top * (b ? 0.8 : 1.1) + Math.sin(t * 0.9 + b) * 0.35, Math.sin(a) * (F + 0.9));
        for (let s = 0; s < 2; s++) wings.place(b * 2 + s, m.compose(at, q.setFromEuler(e.set(0.35, t * 0.3 + b * 2 + s * Math.PI, flap, "YXZ")), size.setScalar(1.9)));
        e.order = "XYZ";
      }
      wings.done();
      POSTS.forEach(([sx, sz], i) => {
        const up = smooth(0.35, 1, 1 - partOpen(PART.post + i, open));
        q.setFromEuler(e.set(Math.sin(t * 1.1 + i) * 0.14, 0, Math.sin(t * 0.9 + i * 2) * 0.17));
        chimes.place(i, m.compose(at.set(sx * (F + 0.78), top + 1.5, sz * F), q, size.setScalar(up)));
      });
      chimes.done();
    },
    poses: [
      (t, i, e2, s) => { e2.set(Math.sin(t * 0.9 + i) * 0.05, Math.sin(t * 0.5 + i * 2) * 0.09, Math.cos(t * 0.8 + i) * 0.05); return 0.03 + Math.sin(t + i) * 0.012; },
      (t, i, e2, s) => { e2.set(0, Math.sin(t * 0.4 + i) * 0.35, Math.sin(t * 0.7 + i) * 0.06); const b = Math.sin(t * 1.1 + i) * 0.03; s.multiply(V(1 + b, 1 - b, 1 + b)); return 0.01; },
      (t, i, e2) => { e2.set(Math.sin(t * 0.7 + i) * 0.03, Math.sin(t * 0.4 + i) * 0.15, Math.cos(t * 0.6 + i) * 0.03); return 0; },
    ],
  };
}
const LIGHT = { sky: "#f4ffe0", ground: "#5a6b3a", ambient: 0.56, sun: "#fff0c4", power: 0.74 };

function shapedWing() {
  const g = shaped(new THREE.OctahedronGeometry(1, 0).scale(0.13, 0.012, 0.11).translate(0.12, 0, 0), (x) => (x > 0.2 ? "#ffd1f0" : "#e66bc4"), { flat: true });
  return withWork(g);
}
/** A one-off shape takes no part in folding or fluttering. */
export function withWork(g) {
  g.setAttribute("aW", new THREE.BufferAttribute(new Uint8Array(g.attributes.position.count * 4), 4));
  return g;
}

function grove(x, W, H) {
  const roll = dice(42), g = x.createLinearGradient(0, 0, 0, H);
  [[0, "#0d3330"], [0.42, "#2c7563"], [0.56, "#57a07a"], [0.7, "#1f5145"], [1, "#0b2622"]].forEach(([at, c]) => g.addColorStop(at, c));
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  [["#3f8a70", 40, 2.5], ["#2a6a58", 30, 4.5], ["#184a40", 20, 7.5]].forEach(([c, n, w], layer) => {
    for (let i = 0; i < n; i++) {
      const at = roll() * W, wide = w * (0.7 + roll() * 0.6), lean = (roll() - 0.5) * 12;
      wrapped(W, at, 20, (px) => {
        x.strokeStyle = c; x.lineWidth = wide; x.beginPath(); x.moveTo(px, H * (0.66 + layer * 0.03)); x.lineTo(px + lean, 0); x.stroke();
        x.strokeStyle = "rgba(10,40,34,.45)"; x.lineWidth = 1;
        for (let y = 15; y < H * 0.66; y += 21 + layer * 6) { const k = px + lean * (1 - y / (H * 0.68)); x.beginPath(); x.moveTo(k - wide / 2, y); x.lineTo(k + wide / 2, y); x.stroke(); }
      });
    }
    const mist = x.createLinearGradient(0, H * 0.45, 0, H * 0.72);
    mist.addColorStop(0, "rgba(140,205,160,0)"); mist.addColorStop(0.6, `rgba(140,205,160,${0.28 - layer * 0.07})`); mist.addColorStop(1, "rgba(140,205,160,0)");
    x.fillStyle = mist; x.fillRect(0, H * 0.45, W, H * 0.3);
  });
}
