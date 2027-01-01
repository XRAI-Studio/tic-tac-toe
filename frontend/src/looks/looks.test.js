import * as THREE from "three";
import { LEVEL_TINTS } from "../game/boardLayout";
import { createLook } from ".";
import { weigh } from "./kit";

const tints = LEVEL_TINTS.dark;
const FRONT = new THREE.Vector3(2, 9, 16);
const each = (root, visit) => root.traverse((o) => { if (o.isMesh || o.isPoints) visit(o); });
function triangles(root) {
  let n = 0;
  root.traverseVisible((o) => { if (o.isMesh) n += (o.geometry.index.count / 3) * (o.isInstancedMesh ? o.count : 1); });
  return n;
}
const full = (N) => Array.from({ length: N ** 3 }, (_, flat) => ({ flat, player: flat % 3, faded: false, won: false }));

describe.each(["bamboo", "jail", "space"])("%s", (id) => {
  test.each([3, 4])("fits a %i-level board and stays light, even when the board is full", (N) => {
    const look = createLook(id, { N, tints, room: true });
    look.setPieces(full(N));
    look.update(3, 0.016, FRONT, 1, 800);
    // Repeated shapes are stored once. These limits are what keeps it so: melting every pole
    // or bar into the frame would go far past them.
    expect(weigh(look.root).shapes).toBeLessThan(260 * 1024);
    expect(triangles(look.root)).toBeLessThan(120000);
    look.dispose();
  });

  test("nothing in it can be pointed at, and the numbers sent to the chip are sound", () => {
    const look = createLook(id, { N: 3, tints, room: true });
    look.setPieces(full(3));
    [[3, 1, FRONT], [40, 0, new THREE.Vector3(-9, -6, 2)], [90, 0.4, new THREE.Vector3(0, 20, 0)]].forEach(([t, spread, eye]) => {
      look.update(t, 0.016, eye, spread, 800);
      look.root.updateMatrixWorld(true);
      each(look.root, (o) => {
        const hits = [];
        o.raycast(new THREE.Raycaster(new THREE.Vector3(0, 9, 9), new THREE.Vector3(0, -1, -1).normalize()), hits);
        expect(hits).toHaveLength(0);
        if (o.instanceMatrix) expect(Array.from(o.instanceMatrix.array).every(Number.isFinite)).toBe(true);
        expect(Array.from(o.geometry.attributes.position.array).every(Number.isFinite)).toBe(true);
        expect(o.matrixWorld.elements.every(Number.isFinite)).toBe(true);
      });
    });
    look.dispose();
  });

  test("each square gets its own player's piece, and moving makes nothing new", () => {
    const look = createLook(id, { N: 3, tints, room: true });
    const shown = () => { let n = 0; look.root.traverse((o) => { if (o.isInstancedMesh && o.instanceMatrix.count === 27 && o.visible) n += o.count; }); return n; };
    look.setPieces([]);
    look.update(3, 0.016, FRONT, 1, 800);
    expect(shown()).toBe(0);
    look.setPieces([{ flat: 0, player: 0 }, { flat: 13, player: 1, won: true }, { flat: 26, player: 2, faded: true }]);
    look.update(3, 0.016, FRONT, 1, 800);
    expect(shown()).toBe(5); // two solid pieces with their ink lines, one faded without
    const before = weigh(look.root).shapes;
    for (let t = 3; t < 30; t += 0.5) look.update(t, 0.016, FRONT, 1, 800);
    expect(weigh(look.root).shapes).toBe(before);
    look.dispose();
  });
});

test("the walls on the viewer's side sink, and the far ones stand", () => {
  const look = createLook("jail", { N: 3, tints, room: true });
  const open = () => look.dials[0].uOpen.value.toArray().map(Math.round);
  look.update(3, 0.016, new THREE.Vector3(0, 8, 16), 1, 800);
  expect(open()).toEqual([1, 0, 0, 0]);
  for (let i = 0; i < 200; i++) look.update(3, 0.05, new THREE.Vector3(-16, 8, -16), 1, 800);
  expect(open()).toEqual([0, 0, 1, 1]);
  look.dispose();
});
