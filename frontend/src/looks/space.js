// A space station. Star: an ice-tipped crystal. Orb: a red world, the only thing here with a
// ring, so scenery is never taken for a piece. Pyramid: a green one with its top floating.
import * as THREE from "three";
import {
  Herd, Kit, PART, POSTS, TAU, V, dials, dice, glows, mix, paint, shaped, smooth, still, surround, wrapped,
} from "./kit";
import { withWork } from "./bamboo";
import { starShape } from "./jail";

const HULL = "#dfe4f5", PANEL = "#8f9ac0", DARK = "#3c4470", GOLD = "#ffc04d", PINK = "#ff6bd6";
const LIGHT = { sky: "#cdd6ff", ground: "#3a3a8a", ambient: 0.48, sun: "#ffffff", power: 0.8, rim: "#4f6bd0", ink: "#0b0a24" };

function pieces() {
  const orb = new Kit(), C = V(0, 0.45, 0), lean = [Math.PI / 2, 0.38, 0];
  orb.own("world", shaped(new THREE.IcosahedronGeometry(0.35, 2), (x, y) => {
    const k = y / 0.35 + Math.sin(x * 9) * 0.06;
    return Math.sin(k * 8) > 0.35 ? "#ff8a80" : k < -0.55 ? "#b30d3c" : "#FF1744";
  }));
  orb.own("halo", shaped(new THREE.TorusGeometry(0.5, 0.06, 4, 22), "#ffffff"));
  orb.at("world", C, 1, {}, [0, 0, 0.38]).at("halo", C, [1, 1, 0.3], { color: "#ffd3b0" }, lean).at("halo", C, [1.17, 1.17, 0.22], { color: "#ff8a80" }, lean);
  const pyramid = new Kit();
  pyramid.at("spike", V(0, 0.02, 0), [0.55, 0.78, 0.55], { color: "#00E676" }, [0, Math.PI / 4, 0]);
  pyramid.at("box", V(0, 0.5, 0), [0.36, 0.06, 0.36], { color: "#04301c" }).at("spike", V(0, 0.64, 0), [0.25, 0.34, 0.25], { color: "#9dffcf" }, [0, Math.PI / 4, 0]);
  return [starShape(0.47, "#2B4FFF", "#9fdcff"), orb.melt(), pyramid.melt()];
}

export function space({ half, tall, levels, tints, room }) {
  const roll = dice(5), Y0 = -0.8, R = half * Math.SQRT2 + 0.5;
  const D = dials({ ...LIGHT, rim: "#3b57b8", floor: Y0 });
  const P = dials({ ...LIGHT, line: 0.018 });
  const kit = new Kit();
  kit.own("hoop", shaped(new THREE.TorusGeometry(R, 0.1, 5, 72).rotateX(Math.PI / 2), "#ffffff"));
  kit.own("plate", shaped(new THREE.CylinderGeometry(1, 0.66, 1, 20), "#ffffff"));

  levels.forEach((h, l) => { // one station ring for each level, with that level's running lights
    const part = PART.ring + l, y = h - 0.02;
    const on = (a, out, up = 0) => V(Math.sin(a) * (R + out), y + up, Math.cos(a) * (R + out));
    kit.at("hoop", V(0, y, 0), 1, { color: PANEL, part });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, kind = (i + l) % 4, turn = [0, a, 0], o = (color, more) => ({ color, part, ...more });
      if (kind === 0) { // a living pod with lit windows
        kit.at("pod", on(a, 0), [0.2, 0.2, 0.2], o(HULL), [0, a + Math.PI / 2, 0]);
        [-0.2, 0, 0.2].forEach((s, k) => kit.at("box", on(a + s / R, 0, 0.03), [0.1, 0.09, 0.44], o("#fff0b8", { lamp: true, flutter: k === 1 ? 0.5 : 0.1, phase: roll() }), turn));
      } else if (kind === 2) { // a solar wing
        kit.at("box", on(a, 0.34, 0.06), [0.52, 0.03, 0.5], o("#3552d8"), turn).at("box", on(a, 0.34, 0.06), [0.03, 0.05, 0.52], o("#a9bcff"), turn);
        kit.at("box", on(a, 0), [0.3, 0.26, 0.22], o(GOLD), turn);
      } else {
        kit.at("box", on(a, 0), [0.42, 0.26, 0.3], o(kind === 1 ? HULL : PANEL), turn);
        if (kind === 1) kit.span("rod", on(a, 0, 0.1), on(a, 0, 0.5), 0.012, o(HULL, { rigid: false })).at("stud", on(a, 0, 0.52), 0.06, o(PINK, { lamp: true, flutter: 1, phase: roll() }));
      }
    }
    for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU; kit.at("box", on(a, -0.1, 0.03), [0.3, 0.075, 0.05], { color: tints[l], part, lamp: true, flutter: 0.85, phase: i / 9 }, [0, a, 0]); }
  });
  POSTS.forEach(([sx, sz], p) => { // masts that tie the rings together
    const part = PART.post + p, x = (sx * R) / Math.SQRT2 * 1.04, z = (sz * R) / Math.SQRT2 * 1.04, top = tall + 1.05;
    [[0.1, 0], [-0.1, 0], [0, 0.1]].forEach(([dx, dz]) => kit.span("rod", V(x + dx, Y0, z + dz), V(x + dx / 2, top, z + dz / 2), 0.03, { color: HULL, part }));
    kit.at("spike", V(x, top, z), [0.12, 0.55, 0.12], { color: GOLD, part }).at("stud", V(x, top + 0.62, z), 0.1, { color: PINK, part, lamp: true, flutter: 0.9, phase: p / 4 });
  });
  // The deck: a reactor under level 1 that everything stands on.
  const deck = { part: PART.floor };
  kit.at("plate", V(0, Y0 - 0.12, 0), [1.5, 0.3, 1.5], { color: HULL, ...deck }).at("plate", V(0, Y0 - 0.42, 0), [0.95, 0.3, 0.95], { color: PANEL, ...deck });
  kit.at("hoop", V(0, Y0, 0), [1, 1.4, 1], { color: DARK });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU, out = (r, y) => V(Math.sin(a) * r, y, Math.cos(a) * r), mid = R * 0.7;
    kit.span("rod", out(1.4, Y0 - 0.12), out(R, Y0), 0.09, { color: i % 2 ? HULL : PANEL, ...deck });
    kit.at("box", out(mid, Y0 - 0.04), [0.5, 0.24, 0.34], { color: i % 2 ? GOLD : HULL, ...deck }, [0, a, 0]);
    kit.at("box", out(mid, Y0 + 0.09), [0.34, 0.05, 0.2], { color: "#7df3ff", lamp: true, flutter: 0.8, phase: i / 8, ...deck }, [0, a, 0]);
  }
  kit.at("plate", V(0, Y0 + 0.05, 0), [1.12, 0.06, 1.12], { color: "#58e6ff", lamp: true, flutter: 0.35, ...deck });
  const frame = kit.build(D, { bare: ["stud"] });

  // Everything that goes round: worlds, rocks, a shuttle, and someone out for a walk.
  const world = (r, detail, color) => still(new THREE.Mesh(withWork(shaped(new THREE.IcosahedronGeometry(r, detail), (x, y, z) => color(x / r, y / r, z / r))), paint(P)));
  const worlds = [
    { m: world(0.5, 3, (a, b, c) => (Math.sin(b * 9 + Math.sin(a * 3 + c * 2) * 0.7) > 0.2 ? "#ffd27a" : Math.sin(b * 17) > 0.6 ? "#b56a3a" : "#e69a4c")), r: 1.05, a: 2.5, w: 0.05, up: 1.0, spin: 0.3, tilt: 0.45 },
    { m: world(0.36, 3, (a, b, c) => (Math.sin(a * 5 + b * 3) + Math.sin(c * 6 - b * 4) > 0.55 ? "#6fe08a" : Math.abs(b) > 0.85 ? "#ffffff" : "#2aa6c9")), r: 0.9, a: 4.1, w: 0.07, up: 1.2, spin: 0.5, tilt: 0.3 },
    { m: world(0.27, 2, (a, b, c) => (Math.sin(a * 11) * Math.sin(b * 12) * Math.sin(c * 10) > 0.3 ? "#7a6bb0" : "#b9a6ee")), r: 1.2, a: 0.4, w: 0.06, up: 2.0, spin: 0.2, tilt: 0.1 },
    { m: world(0.15, 1, (a, b, c) => (Math.sin(a * 8 + c * 6) > 0.5 ? "#8f94aa" : "#cfd3e2")), r: 0.8, a: 5.4, w: 0.09, up: 0.6, spin: 0.4, tilt: 0 },
  ];
  const ROCKS = 24, rocks = new Herd(new Kit().at("stud", V(0, 0, 0), [0.13, 0.085, 0.11], { color: "#8d83b8" }).melt(), P, ROCKS, { ink: false });
  const seeds = Array.from({ length: ROCKS }, () => [roll(), roll(), roll(), roll()]);
  const ship = new Kit();
  ship.span("rod", V(-0.3, 0, 0), V(0.18, 0, 0), 0.13, { color: "#ffffff" }).span("spike", V(0.18, 0, 0), V(0.52, 0, 0), 0.14, { color: "#ff9f40" });
  ship.at("ball", V(0.1, 0.1, 0), 0.075, { color: "#58e6ff" }).span("rod", V(-0.38, 0, 0), V(-0.3, 0, 0), 0.08, { color: DARK });
  [0, TAU / 3, (2 * TAU) / 3].forEach((a) => ship.at("box", V(-0.24, Math.cos(a) * 0.17, Math.sin(a) * 0.17), [0.22, 0.2, 0.03], { color: "#ff9f40" }, [a, 0, 0]));
  const shuttle = new Herd(ship.melt(), P, 1);
  const trail = glows([{ at: V(-0.48, 0, 0), color: "#ffb35c", size: 0.75, pulse: 0.5 }, { at: V(-0.68, 0, 0), color: "#ff6a3c", size: 0.5, pulse: 0.7, phase: 0.4 }, { at: V(-0.86, 0, 0), color: "#ff3c8a", size: 0.34, pulse: 0.8, phase: 0.7 }], P);
  const suit = { color: "#f4f6ff" }, grey = { color: PANEL }, body = new Kit();
  body.at("ball", V(0, 0, 0), [0.16, 0.23, 0.14], suit).at("ball", V(0, 0.34, 0), 0.17, suit).at("ball", V(0, 0.34, 0.08), [0.135, 0.108, 0.108], { color: "#ffb52e" }).at("box", V(0, 0.04, -0.17), [0.24, 0.3, 0.12], grey);
  [-1, 1].forEach((k) => body.span("rod", V(k * 0.06, -0.14, 0), V(k * 0.12, -0.42, 0.05), 0.062, suit).at("ball", V(k * 0.12, -0.45, 0.07), 0.075, grey));
  body.span("rod", V(-0.13, 0.1, 0), V(-0.32, -0.08, 0.06), 0.052, suit).span("rod", V(0.13, 0.1, 0), V(0.34, 0.3, 0.04), 0.052, suit).at("ball", V(0.37, 0.34, 0.04), 0.062, grey);
  const walker = new Herd(body.melt(), P, 1);
  const core = glows([{ at: V(0, Y0 + 0.15, 0), color: "#4fdcff", size: 5, pulse: 0.3, power: 0.28 }, { at: V(0, Y0 - 0.55, 0), color: "#8a6bff", size: 2.2, pulse: 0.5, power: 0.5, phase: 0.2 }], D);

  const life = [...worlds.map((w) => w.m), rocks.group, shuttle.group, trail, walker.group, core];
  let sky = null, comet = null;
  if (!room) { // the flat page also gets a sky, a giant world low down and a comet now and then
    sky = surround(nebula);
    const stars = glows(Array.from({ length: 420 }, () => {
      const z = roll() * 2 - 1, a = roll() * TAU, r = Math.sqrt(1 - z * z), big = roll() > 0.94;
      return { at: V(r * Math.cos(a) * 95, z * 95, r * Math.sin(a) * 95), color: ["#ffffff", "#bcd4ff", "#ffe2b8", "#ffc4ec"][Math.floor(roll() * 4)], size: big ? 3.8 : 0.95 + roll() * 0.75, phase: roll(), pulse: 0.75 };
    }), D);
    const giant = still(new THREE.Mesh(withWork(shaped(new THREE.SphereGeometry(20, 28, 20), (x, y, z) => ["#21185a", "#2b1f6e", "#382682", "#2a3484", "#34458f"][Math.floor((Math.sin((y / 20 + Math.sin(x * 0.19 + z * 0.11) * 0.05) * 13) * 0.5 + 0.5) * 4.99)])), paint(P)));
    giant.position.set(-34, -38, -46); giant.renderOrder = -8;
    sky?.add(stars, giant);
    comet = glows([0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ at: V(-i * 0.42, 0, 0), color: i ? ["#9fe8ff", "#7fb4ff", "#8f7bff"][i % 3] : "#ffffff", size: 1 - i * 0.1, power: 1 - i * 0.11 })), P);
    life.push(comet);
  }

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), at = V(0, 0, 0), ahead = V(0, 0, 0), size = V(1, 1, 1), right = V(1, 0, 0), one = V(1, 1, 1);
  /** Round the board: low in front of you, high behind it, so nothing crosses a square. In a
   *  real room things set before they reach the front, where the buttons are and a table may be. */
  const path = (a, out, up, cam, top, into) => {
    const c = Math.cos(a), s = Math.sin(a), f = c * cam.x + s * cam.z;
    into.set(c * (R + out), mix(top + up, Y0 - (room ? 0.1 : 0.55), smooth(-0.65, 0.35, f)), s * (R + out));
    return room ? 1 - smooth(0.1, 0.45, Math.max(f, s)) : 1;
  };
  return {
    dials: [D, P], pieces: pieces(), frame, life, surround: sky,
    tick({ t, yaw, cam, top }) {
      D.uSpin.value.set(t * 0.05, -t * 0.04, t * 0.06, -t * 0.05);
      worlds.forEach((w) => {
        w.m.scale.setScalar(Math.max(0.001, path(w.a + t * w.w, w.r, w.up, cam, top, w.m.position)));
        w.m.rotation.set(w.tilt, t * w.spin, 0);
      });
      const s = 1.2 - t * 0.16, seen = path(s, 0.55, 1.6, cam, top, at); path(s - 0.05, 0.55, 1.6, cam, top, ahead);
      shuttle.place(0, m.compose(at, q.setFromUnitVectors(right, ahead.sub(at).normalize()), size.setScalar(Math.max(0.001, seen)))); shuttle.done();
      trail.position.copy(at); trail.quaternion.copy(q); trail.scale.setScalar(Math.max(0.001, seen)); trail.visible = seen > 0.3;
      const back = yaw + Math.PI - 0.62;
      at.set(Math.cos(back) * (R + 0.2), top + 1.2 + Math.sin(t * 0.6) * 0.16, Math.sin(back) * (R + 0.2));
      walker.place(0, m.compose(at, q.setFromEuler(e.set(Math.sin(t * 0.4) * 0.25, Math.atan2(cam.x, cam.z) + Math.sin(t * 0.3) * 0.4, Math.sin(t * 0.9) * 0.22)), one)); walker.done();
      seeds.forEach((r, i) => {
        const k = path((i / ROCKS) * TAU + t * 0.03 + r[0] * 0.3, 0.65 + r[1] * 0.75, 0.6 + r[2] * 1.3, cam, top, at); at.y += (r[3] - 0.5) * 0.5;
        rocks.place(i, m.compose(at, q.setFromEuler(e.set(t * (0.2 + r[1]), t * r[2], 0)), size.setScalar(Math.max(0.001, k * (0.45 + r[3] * 1.1)))));
      });
      rocks.done();
      if (comet) {
        const k = (t * 0.07 + 0.35) % 1, a = yaw + Math.PI + mix(0.9, -0.9, k);
        comet.position.set(Math.cos(a) * 9, top + 4.6 + Math.sin(k * Math.PI) * 1.6, Math.sin(a) * 9);
        comet.rotation.set(0, -a + Math.PI / 2, mix(0.35, -0.35, k)); comet.scale.setScalar(Math.max(0.01, smooth(0, 0.15, k) * smooth(1, 0.85, k)));
      }
    },
    poses: [
      (t, i, e2, s) => { e2.set(Math.sin(t * 0.5 + i) * 0.08, Math.sin(t * 0.3 + i) * 0.35, Math.cos(t * 0.45 + i) * 0.08); s.multiplyScalar(1 + Math.sin(t * 1.3 + i) * 0.025); return 0.05 + Math.sin(t * 0.8 + i) * 0.035; },
      (t, i, e2) => { e2.set(Math.sin(t * 0.5 + i) * 0.1, t * 0.35 + i, 0); return 0.05 + Math.sin(t * 0.7 + i) * 0.035; },
      (t, i, e2) => { e2.set(0, t * 0.3 + i, 0); return 0.05 + Math.sin(t * 0.6 + i) * 0.03; },
    ],
  };
}

function nebula(x, W, H) {
  const roll = dice(99), g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#0e0a30"); g.addColorStop(0.5, "#1b1048"); g.addColorStop(1, "#090720");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = "lighter";
  const clouds = ["120,40,190", "30,90,200", "210,50,140", "20,140,170", "90,60,220"];
  for (let i = 0; i < 90; i++) {
    const t = roll(), y = H * (0.5 + Math.sin(t * TAU + 0.6) * 0.18 + (roll() - 0.5) * 0.37), r = W * (0.04 + roll() * 0.117), c = clouds[Math.floor(roll() * 5)], a = 0.035 + roll() * 0.065;
    wrapped(W, t * W, r, (px) => {
      const k = x.createRadialGradient(px, y, 0, px, y, r); k.addColorStop(0, `rgba(${c},${a})`); k.addColorStop(1, `rgba(${c},0)`);
      x.fillStyle = k; x.fillRect(px - r, y - r, r * 2, r * 2);
    });
  }
}
