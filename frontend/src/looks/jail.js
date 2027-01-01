// A rusty cage hung from a chain. Star: blue enamel with pale tips. Orb: the iron ball
// off the end of a chain. Pyramid: a riveted green spike.
import * as THREE from "three";
import {
  Herd, Kit, PART, POSTS, TAU, V, WALLS, dials, dice, glows, mix, partOpen, shaped, smooth, surround, tone,
} from "./kit";
import { withWork } from "./bamboo";
import { starTriangles } from "../game/starShape";

const RUST = ["#8a4324", "#a3532a", "#6b3524", "#b8662f", "#5a3a36"];
const STEEL = "#b9b4c8", IRON = "#4b4657";

/** The game's own star, with its tips in another colour. */
export function starShape(size, body, tip) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(starTriangles(), 3));
  g.computeVertexNormals();
  return withWork(shaped(g.scale(size, size, size).translate(0, size, 0), (x, y, z) => (Math.hypot(x, y - size, z) > size * 0.9 ? tip : body), { flat: true }));
}
/** Links of a chain, each turned a quarter from the last. */
const link = (r, t) => shaped(new THREE.TorusGeometry(r, t, 4, 9).scale(0.8, 1.35, 1), "#ffffff");

function pieces() {
  const orb = new Kit(), C = V(0, 0.42, 0);
  orb.own("iron", shaped(new THREE.IcosahedronGeometry(0.4, 2), (x, y, z) => (Math.sin(x * 17 + z * 9) * Math.sin(y * 15 + z * 6) > 0.8 ? "#7d2030" : "#FF1744")));
  orb.own("band", shaped(new THREE.TorusGeometry(0.4, 0.045, 4, 18), "#ffffff"));
  orb.own("link", link(0.075, 0.025));
  orb.at("iron", C, 1).at("band", C, 1, { color: IRON }, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) orb.at("stud", V(Math.cos((i / 8) * TAU) * 0.45, 0.42, Math.sin((i / 8) * TAU) * 0.45), 0.045, { color: STEEL });
  orb.at("lash", V(0, 0.83, 0), [0.13, 0.1, 0.13], { color: IRON });
  [[0, 0.92, 0, 0], [0.09, 0.95, Math.PI / 2, 0.5], [0.18, 0.9, 0, 1]].forEach(([x, y, a, b]) => orb.at("link", V(x, y, 0), 1, { color: "#8d879c" }, [0, a, b]));

  const pyramid = new Kit();
  pyramid.at("spike", V(0, 0.07, 0), [0.55, 0.78, 0.55], { color: "#00E676" }, [0, Math.PI / 4, 0]);
  pyramid.at("box", V(0, 0.05, 0), [0.84, 0.1, 0.84], { color: IRON });
  pyramid.at("spike", V(0, 0.66, 0), [0.15, 0.24, 0.15], { color: STEEL }, [0, Math.PI / 4, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    [-0.13, 0.13].forEach((o) => pyramid.at("stud", V(Math.sin(a) * 0.3 + Math.cos(a) * o, 0.24, Math.cos(a) * 0.3 - Math.sin(a) * o), 0.04, { color: STEEL }));
  }
  return [starShape(0.45, "#1c3af0", "#9db2ff"), orb.melt(), pyramid.melt()];
}

export function jail({ half, tall, levels, tints, room }) {
  const roll = dice(11), F = half + 0.93, Y0 = -0.75, YT = tall + 1.0, apex = YT + 1.2;
  const light = { sky: "#cfc4ff", ground: "#6b3a24", ambient: 0.5, sun: "#ffc98a", power: 0.82, rim: "#4a2410", ink: "#160a08" };
  const D = dials({ ...light, line: 0.024, wear: 0.24, floor: Y0 });
  const S = dials({ ...light, line: 0.022, floor: Y0 }); // the stones, which don't swing with the cage
  const L = dials({ ...light, line: 0.016 });
  const stones = new Kit(), kit = new Kit(), rust = () => RUST[Math.floor(roll() * 5)];

  const n = Math.round((2 * F + 0.5) / 1.05), wide = (2 * F + 0.5) / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const h = 0.26 + roll() * 0.09;
    stones.at("box", V((i - (n - 1) / 2) * wide, Y0 - 0.28 + h / 2, (j - (n - 1) / 2) * wide), [wide * 0.95, h, wide * 0.95],
      { color: tone(["#6d6a80", "#7c778c", "#5d5b72", "#74708a"][Math.floor(roll() * 4)], 0.9 + roll() * 0.2), part: PART.floor });
  }
  for (let i = 0; i < 40; i++) { // straw
    const a = roll() * TAU, r = half * 1.05 + roll() * 0.8, from = V(Math.cos(a) * r, Y0 + 0.08, Math.sin(a) * r), b = roll() * TAU;
    stones.span("rod", from, from.clone().add(V(Math.cos(b) * 0.4, 0.06 + roll() * 0.14, Math.sin(b) * 0.4)), 0.016, { color: roll() > 0.5 ? "#e2bd5e" : "#c39a3f", part: PART.floor });
  }

  // Five roof ribs, drawn once and repeated on each side.
  const rib = new Kit(), ribs = [];
  [-2, -1, 0, 1, 2].forEach((i) => {
    const w = (i * F) / 2.36;
    const path = new THREE.CatmullRomCurve3([V(w, YT + 0.1, F), V(w * 0.92, YT + 0.75, F - 0.45), V(w * 0.48, apex - 0.13, F - 1.7), V(w * 0.13, apex, 0.34)]);
    ribs.push(new THREE.TubeGeometry(path, 8, 0.055, 5));
  });
  kit.own("ribs", shaped(joined(ribs), "#ffffff"));
  WALLS.forEach((d, w) => {
    const part = PART.wall + w, side = V(d.z, 0, -d.x), turn = [0, Math.atan2(d.x, d.z), 0];
    const at = (s, y, off = 0) => side.clone().multiplyScalar(s).addScaledVector(d, F + off).setY(y);
    stones.at("box", at(0, Y0 - 0.14, 0.32), [2 * F + 0.75, 0.26, 0.16], { color: "#5a3a36" }, turn);
    const bars = Math.round((2 * F) / 0.66);
    for (let i = 1; i < bars; i++) { const s = mix(-F, F, i / bars); kit.span("rod", at(s, Y0), at(s, YT), 0.07, { color: rust(), part }); }
    levels.forEach((h, l) => { // a strap at each level's height, painted in that level's colour
      kit.at("box", at(0, h - 0.06), [2 * F, 0.19, 0.1], { color: "#6b3524", part }, turn);
      kit.at("box", at(0, h - 0.06), [2 * F - 0.5, 0.065, 0.125], { color: tints[l], part }, turn);
    });
    kit.at("box", at(0, YT), [2 * F + 0.1, 0.36, 0.17], { color: "#8a4324", part }, turn);
    for (let i = 0; i < 8; i++) [-1, 1].forEach((k) => kit.at("stud", at(mix(-F + 0.35, F - 0.35, i / 7), YT, 0.1 * k), 0.06, { color: "#d08a4e", part }));
    kit.put("ribs", new THREE.Matrix4().makeRotationY(turn[1]), { color: RUST[w], part, toLid: true });
  });
  POSTS.forEach(([sx, sz], p) => {
    const part = PART.post + p;
    kit.span("box", V(sx * F, (Y0 + YT) / 2, sz * F), V(sx * F, (Y0 + YT) / 2 + YT - Y0 + 0.3, sz * F), 0.3, { color: "#7a3c24", part });
    kit.at("spike", V(sx * F, YT + 0.16, sz * F), [0.24, 0.5, 0.24], { color: "#c9773a", part }, [0, Math.PI / 4, 0]);
  });
  kit.own("ring", shaped(new THREE.TorusGeometry(0.36, 0.09, 6, 16).rotateX(Math.PI / 2), "#ffffff")).own("link", link(0.15, 0.048));
  kit.at("ring", V(0, apex, 0), 1, { color: "#8a4324", part: PART.lid, toLid: true });
  for (let i = 0; i < 4; i++) kit.at("link", V(0, apex + 0.23 + i * 0.31, 0), 1, { color: i % 2 ? "#6b3524" : "#a3532a", part: PART.lid, toLid: true }, [0, (i % 2) * Math.PI / 2, 0]);
  const frame = new THREE.Group().add(stones.build(S), kit.build(D, { bare: ["stud"] }));

  // Lanterns, the keys (on the outside, of course) and someone small who lives here.
  const lamp = new Kit();
  lamp.span("rod", V(0, -0.62, 0), V(0, 0, 0), 0.02, { color: "#4b3a3a" });
  lamp.at("spike", V(0, -0.82, 0), [0.28, 0.24, 0.28], { color: "#6b3524" }).at("box", V(0, -1.27, 0), [0.34, 0.09, 0.34], { color: "#6b3524" });
  POSTS.forEach(([x, z]) => lamp.span("rod", V(x * 0.15, -1.25, z * 0.15), V(x * 0.15, -0.8, z * 0.15), 0.02, { color: "#4b2d26" }));
  const lanterns = new Herd(lamp.melt(), L, 4);
  const flames = glows(POSTS.flatMap((_, i) => [
    { at: V(0, 0, 0), color: "#ff9a3c", size: 2, power: 0.5, pulse: 0.28, phase: i * 0.3 },
    { at: V(0, 0, 0), color: "#fff2b0", size: 0.55, pulse: 0.2, phase: i * 0.3 },
  ]), D);
  const bunch = new Kit();
  bunch.own("link", link(0.15, 0.022)).at("link", V(0, -0.2, 0), 1, { color: "#e0b04a" });
  [-0.45, 0, 0.45].forEach((a, i) => {
    const o = { color: i === 1 ? "#f0c75a" : STEEL }, on = (x, y) => V(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a) - 0.36, 0);
    bunch.span("rod", on(0, 0), on(0, -0.58), 0.032, o).at("link", on(0, -0.06), [0.6, 0.45, 1], o, [0, 0, a]);
    bunch.at("box", on(0.09, -0.53), [0.17, 0.07, 0.045], o, [0, 0, a]).at("box", on(0.07, -0.4), [0.13, 0.06, 0.045], o, [0, 0, a]);
  });
  const keys = new Herd(bunch.melt(), L, 2);
  const mouse = new Herd(mouseShape(), L, 1);
  const dust = glows(Array.from({ length: 16 }, () => ({ at: V((roll() - 0.5) * 2.6 * F, Y0 + roll() * (tall + 2), (roll() - 0.5) * 2.6 * F), color: "#ffcf8a", size: 0.09, phase: roll(), pulse: 0.8, drift: 0.5, power: 0.7 })), D);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), at = V(0, 0, 0), size = V(1, 1, 1);
  const glow = flames.geometry.attributes.position; glow.setUsage(THREE.DynamicDrawUsage);
  return {
    dials: [D, S, L], pieces: pieces(), frame,
    life: [lanterns.group, flames, keys.group, mouse.group, dust],
    surround: room ? null : surround(dungeon),
    apex: 2.2,
    tick({ t, open, top, still: frozen }) {
      const a = Math.sin(t * 0.7) * 0.15, b = Math.sin(t * 0.47 + 1) * 0.1, pin = top + 2.35, span = top + 2.35 - Y0;
      D.uSway.value.set(-a, pin, -b, 1 / span); // hung from the chain, so it swings from the top
      const shift = (y) => (y - pin) / span;
      POSTS.forEach(([sx, sz], i) => {
        const up = 1 - partOpen(PART.post + i, open), y = mix(Y0, top + 0.9, up), k = Math.max(0.001, smooth(0.45, 1, up)), s = shift(y);
        at.set(sx * (F + 0.42) - a * s, y, sz * (F + 0.42) - b * s);
        lanterns.place(i, m.compose(at, q.setFromEuler(e.set(Math.sin(t * 1.3 + i) * 0.13, 0, Math.sin(t * 1.05 + i * 2) * 0.15)), size.setScalar(k)));
        const hang = k < 0.6 ? 1e4 : 0; // a folded lantern's light goes far out of view
        at.set(0, -1.05, 0).applyMatrix4(m);
        glow.setXYZ(i * 2, at.x, at.y + hang, at.z); glow.setXYZ(i * 2 + 1, at.x, at.y + hang, at.z);
      });
      lanterns.done(); glow.needsUpdate = true;
      [2, 3].forEach((w, i) => {
        const d = WALLS[w], up = 1 - open[w], y = top + 0.85, s = shift(y);
        at.set(d.x * (F - 0.2) + d.z * F * 0.66 - a * s, y, d.z * (F - 0.2) - d.x * F * 0.66 - b * s);
        q.setFromEuler(e.set(0, Math.atan2(d.x, d.z), Math.sin(t * 1.7 + i) * 0.22));
        keys.place(i, m.compose(at, q, size.setScalar(Math.max(0.001, smooth(0.5, 1, up)) * 1.15)));
      });
      keys.done();
      // Scurries a stretch, stops to sniff, goes on, round the edge of the floor.
      const go = t * 0.16, step = go % 1, E = F - 0.28, p = ((Math.floor(go) + smooth(0.15, 0.75, step)) * 0.95) % 4, f = (p % 1) * 2 - 1;
      const [x, z, face] = [[f * E, E, 0], [E, -f * E, Math.PI / 2], [-f * E, -E, Math.PI], [-E, f * E, -Math.PI / 2]][Math.floor(p)];
      const run = frozen ? 0 : smooth(0.15, 0.25, step) * smooth(0.75, 0.65, step);
      at.set(x, Y0 + 0.06 + Math.abs(Math.sin(t * 11)) * 0.05 * run, z);
      mouse.place(0, m.compose(at, q.setFromEuler(e.set(0, face, (1 - run) * (0.12 + Math.sin(t * 6) * 0.05))), size.setScalar(1)));
      mouse.done();
    },
    poses: [
      (t, i, e2) => { e2.set(Math.sin(t * 0.6 + i) * 0.06, Math.sin(t * 0.35 + i) * 0.3, Math.cos(t * 0.5 + i) * 0.06); return 0.03 + Math.sin(t * 0.9 + i) * 0.02; },
      (t, i, e2) => { e2.set(0, i * 1.3, Math.sin(t * 0.8 + i) * 0.14); return 0.01; },
      (t, i, e2) => { e2.set(0, Math.sin(t * 0.3 + i) * 0.2, 0); return 0; },
    ],
  };
}

function joined(list) {
  const g = new THREE.BufferGeometry(), pos = [], nor = [], index = [];
  list.forEach((s) => {
    const at = pos.length / 3;
    pos.push(...s.attributes.position.array); nor.push(...s.attributes.normal.array);
    index.push(...Array.from(s.index.array, (i) => i + at)); s.dispose();
  });
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return g.setIndex(index);
}

function mouseShape() {
  const k = new Kit(), fur = { color: "#a79fb8" }, pink = { color: "#e7a9b8" };
  k.at("ball", V(0, 0.15, 0), [0.23, 0.16, 0.155], fur).at("ball", V(0.24, 0.2, 0), [0.145, 0.115, 0.115], fur).at("stud", V(0.385, 0.19, 0), 0.032, { color: "#ff8fa8" });
  [-1, 1].forEach((s) => {
    k.at("ball", V(0.18, 0.34, s * 0.09), [0.03, 0.09, 0.09], pink).at("stud", V(0.33, 0.245, s * 0.06), 0.025, { color: "#140c14" });
  });
  [[-0.2, 0.1, -0.38, 0.05], [-0.38, 0.05, -0.53, 0.13], [-0.53, 0.13, -0.64, 0.27]].forEach(([a, b, c, d]) => k.span("rod", V(a, b, 0), V(c, d, 0), 0.018, pink));
  return k.melt();
}

function dungeon(x, W, H) {
  const roll = dice(17), rows = 22, n = 32, h = H / rows, w = W / n;
  x.fillStyle = "#1c1524"; x.fillRect(0, 0, W, H);
  for (let r = 0; r < rows; r++) for (let i = 0; i <= n; i++) {
    const v = roll(), at = i * w - (r % 2 ? w / 2 : 0);
    x.fillStyle = `rgb(${52 + v * 20},${42 + v * 16},${66 + v * 22})`; x.fillRect(at + 1, r * h + 1, w - 2, h - 2);
    x.fillStyle = "rgba(255,255,255,.05)"; x.fillRect(at + 1, r * h + 1, w - 2, 1.5);
  }
  [0.12, 0.45, 0.78].forEach((k) => {
    const g = x.createRadialGradient(k * W, H * 0.42, 0, k * W, H * 0.42, W * 0.22);
    g.addColorStop(0, "rgba(255,150,60,.42)"); g.addColorStop(0.5, "rgba(230,90,40,.14)"); g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
  });
  const dark = x.createLinearGradient(0, 0, 0, H);
  [[0, 0.8], [0.4, 0], [0.62, 0.1], [1, 0.85]].forEach(([at, a]) => dark.addColorStop(at, `rgba(8,4,14,${a})`));
  x.fillStyle = dark; x.fillRect(0, 0, W, H);
}
