// Puts a board look together: the frame, the life around it and the pieces, in step with the
// levels and with where the player is looking from. Plain three.js, so it can be drawn and
// measured without the page. components/board/LookLayer.jsx puts it in the game.
import * as THREE from "three";
import { TILE_THICKNESS, boardSpec, levelY, tileCenter, traySize } from "../game/boardLayout";
import { Herd, V, WALLS, dials, smooth } from "./kit";
import { bamboo } from "./bamboo";
import { jail } from "./jail";
import { space } from "./space";

const MAKERS = { bamboo, jail, space };
const FADED = 0.32;

/** room: true when it stands in the player's own room (AR), so nothing is painted behind it. */
export function createLook(id, { N, tints, room = false }) {
  const { step, tile } = boardSpec(N);
  const levels = Array.from({ length: N }, (_, l) => levelY(N, l, 1, "bottom"));
  const tall = levels[N - 1];
  const look = MAKERS[id]({ N, step, tints, room, levels, tall, half: traySize(N) / 2 });
  const [main] = look.dials;
  const root = new THREE.Group().add(look.frame, ...look.life);

  // Pieces. Every star on the board is one shape drawn many times, and so for the others.
  const own = dials({});
  Object.assign(own, main, {
    uT: main.uT, uSway: { value: new THREE.Vector4() }, uOpen: { value: new THREE.Vector4() }, uSpin: { value: new THREE.Vector4() },
    uLid: { value: 0 }, uUnder: { value: 0 }, uSquash: { value: 1 }, uWear: { value: 0 }, uLine: { value: 0.024 * (tile / 1.2) },
  });
  const all = N ** 3;
  const herds = look.pieces.map((shape) => {
    const pair = { solid: new Herd(shape, own, all).count(0), faded: new Herd(shape, own, all, { ink: false, opacity: FADED }).count(0) };
    root.add(pair.solid.group, pair.faded.group);
    return pair;
  });
  let pieces = [], squash = 1;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), size = V(1, 1, 1), at = V(0, 0, 0);
  const floors = look.dials.map((D) => D.uFloor.value);
  const open = [0, 0, 0, 0];
  let first = true;

  return {
    root, dials: look.dials, surround: look.surround,
    /** list: [{ flat, player, faded, won }] */
    setPieces(list) { pieces = list; },
    /** t: seconds of movement. dt: real seconds. eye: the viewer, in this board's own space.
     *  spread: 0 stacked to 1 apart. height: how many dots tall the picture is. */
    update(t, dt, eye, spread, height, frozen = false) {
      const flat = Math.hypot(eye.x, eye.z) || 1e-3, cam = main.uCam.value.set(eye.x / flat, 0, eye.z / flat);
      squash = (step + boardSpec(N).spread * spread) / (step + boardSpec(N).spread);
      const top = tall * squash, pitch = Math.atan2(eye.y - top / 2, flat);
      WALLS.forEach((d, i) => { // walls on the viewer's side sink out of the way
        const goal = smooth(0.02, 0.26, d.dot(cam));
        open[i] += (goal - open[i]) * (first ? 1 : Math.min(1, dt * 5));
      });
      first = false;
      const under = smooth(-0.02, -0.2, pitch);
      look.dials.forEach((D, i) => {
        D.uT.value = t; D.uH.value = height; D.uOpen.value.fromArray(open); D.uCam.value.copy(cam);
        D.uTall.value = tall; D.uSquash.value = squash;
        D.uLid.value = smooth(0.75, 1, pitch); D.uUnder.value = under;
        D.uFloor.value = floors[i] + (top + 1 - floors[i]) * under; // seen from below, walls fold up instead
        D.uApex.value.set(0, top + (look.apex ?? 0), 0);
      });
      look.tick({ t, cam, yaw: Math.atan2(cam.z, cam.x), open, top, still: frozen });

      const n = herds.map(() => [0, 0]);
      for (const { flat: f, player, faded, won } of pieces) {
        const herd = herds[player], which = faded ? 1 : 0, c = tileCenter(N, Math.floor(f / N) % N, f % N);
        size.setScalar((tile / 1.2) * (won ? 1.12 + Math.sin(t * 4) * 0.05 : 1)); e.set(0, 0, 0);
        const lift = look.poses[player](t, f, e, size);
        at.set(c.x, levels[Math.floor(f / (N * N))] * squash + TILE_THICKNESS / 2 + lift * (tile / 1.2), c.z);
        (faded ? herd.faded : herd.solid).place(n[player][which]++, m.compose(at, q.setFromEuler(e), size));
      }
      herds.forEach((h, p) => { h.solid.count(n[p][0]).done(); h.faded.count(n[p][1]).done(); });
    },
    dispose() {
      [root, look.surround].forEach((part) => part?.traverse((o) => {
        o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); if (o.isInstancedMesh) o.dispose();
      }));
    },
  };
}
