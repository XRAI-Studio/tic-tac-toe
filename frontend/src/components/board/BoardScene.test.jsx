import ReactThreeTestRenderer from "@react-three/test-renderer";
import { useState } from "react";
import * as THREE from "three";
import { emptyBoard, idx } from "../../game/logic";
import { cameraFraming, cellName } from "../../game/boardLayout";
import BoardScene from "./BoardScene";

// The test page has no real canvas to draw labels on, so record what they say instead.
const mockLabels = new Set();
jest.mock("./Label", () => ({
  LabelSprite: ({ text }) => { mockLabels.add(text); return null; },
  LabelPlate: () => null,
}));

const hitBoxes = (r) => r.scene.findAll((n) => n.instance.name === "square");

function Harness({ N, board, onPlay, pickOn, ...rest }) {
  const [hovered, setHovered] = useState(null);
  return (
    <BoardScene
      N={N} board={board} currentPlayer={0} onPlay={onPlay} winningLine={null} exploded
      pickOn={pickOn} hovered={hovered} onHover={setHovered} {...rest}
    />
  );
}

beforeEach(() => mockLabels.clear());

test.each([3, 4])("pressing a square on a %i-level board plays that square", async (N) => {
  const onPlay = jest.fn();
  const r = await ReactThreeTestRenderer.create(<Harness N={N} board={emptyBoard(N)} onPlay={onPlay} />);
  const boxes = hitBoxes(r);
  expect(boxes).toHaveLength(N ** 3);

  const flat = idx(N, 1, 0, 2);
  await r.fireEvent(boxes[flat], "click", { pointerId: 1 });
  expect(onPlay).toHaveBeenCalledTimes(1);
  expect(onPlay).toHaveBeenCalledWith(flat);
  await r.unmount();
});

test("a finger tap plays a square, a slide or a second finger does not", async () => {
  const onPlay = jest.fn();
  const r = await ReactThreeTestRenderer.create(<Harness N={3} board={emptyBoard(3)} onPlay={onPlay} />);
  const finger = async (from, to, isPrimary = true) => {
    const at = (type, x) => ({ pointerId: 1, nativeEvent: { type, pointerType: "touch", isPrimary, clientX: x, clientY: 0 } });
    await r.fireEvent(hitBoxes(r)[7], "pointerDown", at("pointerdown", from));
    await r.fireEvent(hitBoxes(r)[7], "pointerUp", at("pointerup", to));
  };
  await finger(100, 140);
  await finger(100, 100, false);
  expect(onPlay).not.toHaveBeenCalled();
  await finger(100, 103);
  expect(onPlay).toHaveBeenCalledTimes(1);
  expect(onPlay).toHaveBeenCalledWith(7);
  await r.unmount();
});

test("a taken square, or a finished game, cannot be played", async () => {
  const onPlay = jest.fn();
  const board = emptyBoard(3);
  board[4] = 1;
  const r = await ReactThreeTestRenderer.create(<Harness N={3} board={board} onPlay={onPlay} />);
  await r.fireEvent(hitBoxes(r)[4], "click", { pointerId: 1 });
  await r.update(<Harness N={3} board={board} onPlay={onPlay} disabled />);
  await r.fireEvent(hitBoxes(r)[5], "click", { pointerId: 1 });
  expect(onPlay).not.toHaveBeenCalled();
  await r.unmount();
});

test("pointing at a square names it, and only that pointer's leaving clears it", async () => {
  const r = await ReactThreeTestRenderer.create(<Harness N={3} board={emptyBoard(3)} onPlay={() => {}} />);
  const flat = idx(3, 1, 0, 2);
  const name = cellName(3, flat);
  await r.fireEvent(hitBoxes(r)[flat], "pointerOver", { pointerId: 1 });
  expect(mockLabels.has(name)).toBe(true);

  mockLabels.clear();
  await r.fireEvent(hitBoxes(r)[flat], "pointerOut", { pointerId: 2 }); // the other hand
  await r.update(<Harness N={3} board={emptyBoard(3)} onPlay={() => {}} />);
  expect(mockLabels.has(name)).toBe(true);

  await r.fireEvent(hitBoxes(r)[flat], "pointerOut", { pointerId: 1 });
  mockLabels.clear();
  await r.update(<Harness N={3} board={emptyBoard(3)} onPlay={() => {}} />);
  expect(mockLabels.has(name)).toBe(false);
  await r.unmount();
});

test("focusing a level leaves only that level's squares to press", async () => {
  const r = await ReactThreeTestRenderer.create(
    <Harness N={3} board={emptyBoard(3)} onPlay={() => {}} activeLevel={2} />
  );
  expect(hitBoxes(r)).toHaveLength(9);
  await r.unmount();
});

test("draws a won game and the levels gliding apart", async () => {
  const board = emptyBoard(3);
  [0, 13, 26].forEach((f) => { board[f] = 1; });
  board[1] = 0;
  board[2] = 2;
  const r = await ReactThreeTestRenderer.create(
    <Harness N={3} board={board} onPlay={() => {}} winningLine={[0, 13, 26]} lastMove={26} disabled />
  );
  await r.advanceFrames(30, 0.016);
  expect(r.scene.findAll((n) => n.instance.geometry?.type === "TubeGeometry")).toHaveLength(1);
  expect(r.scene.findAll((n) => n.instance.visible && n.instance.geometry?.type === "SphereGeometry")).toHaveLength(3); // orbs
  expect(r.scene.findAll((n) => n.instance.geometry?.attributes?.position?.count === 216)).toHaveLength(1); // the star
  expect(r.scene.findAll((n) => n.instance.geometry?.type === "ConeGeometry")).toHaveLength(1);
  await r.unmount();
});

// Clicks used to land one square too near, because the unseen blocks that catch them were tall
// enough to hide the square behind.
test.each([3, 4])("on a %i-level board, aiming at the middle of a square meets that square", async (N) => {
  const r = await ReactThreeTestRenderer.create(<Harness N={N} board={emptyBoard(N)} onPlay={() => {}} />);
  const squares = hitBoxes(r).map((n) => n.instance);
  squares.forEach((s) => s.updateWorldMatrix(true, false));
  const eye = new THREE.Vector3(0.32, 0.52, 0.79).setLength(cameraFraming(N, 1440, 800).dist); // the starting view
  const wrong = squares.filter((square, flat) => {
    const middle = square.getWorldPosition(new THREE.Vector3());
    const aim = new THREE.Raycaster(eye, middle.sub(eye).normalize());
    const level = Math.floor(flat / (N * N)); // levels may overlap on screen, squares of one may not
    return aim.intersectObjects(squares.slice(level * N * N, (level + 1) * N * N))[0]?.object !== square;
  });
  expect(wrong).toHaveLength(0);
  await r.unmount();
});

test("only a headset gets the tall space to pinch in, and only a piece gets a shape of its own", async () => {
  const named = (r, name) => r.scene.findAll((n) => n.instance.name === name);
  const board = emptyBoard(3);
  board[4] = 0;
  const r = await ReactThreeTestRenderer.create(<Harness N={3} board={board} onPlay={() => {}} />);
  expect(named(r, "reach")).toHaveLength(0);
  expect(named(r, "piece")).toHaveLength(1);
  await r.update(<Harness N={3} board={board} onPlay={() => {}} pickOn="press" />);
  expect(named(r, "reach")).toHaveLength(27);
  await r.unmount();
});

test("a board look draws the pieces itself, and the squares still answer", async () => {
  const onPlay = jest.fn();
  const board = emptyBoard(3);
  board[4] = 0;
  board[9] = 1;
  const show = (look) => <Harness N={3} board={board} onPlay={onPlay} look={look} scenery={false} />;
  const r = await ReactThreeTestRenderer.create(show("plain"));
  const squares = hitBoxes(r);
  // Looked up in the scene itself, because the test page's own search stops at ready-made art.
  const count = (wanted) => { let n = 0; r.scene.instance.traverseVisible((o) => { if (wanted(o)) n += 1; }); return n; };
  const plainOrbs = () => count((o) => o.geometry?.type === "SphereGeometry");
  const art = () => count((o) => o.isInstancedMesh);
  expect([plainOrbs(), art()]).toEqual([1, 0]);

  await r.update(show("bamboo"));
  await ReactThreeTestRenderer.act(async () => { await import("../../looks"); await new Promise((done) => setTimeout(done)); });
  await r.advanceFrames(3, 0.016);
  expect(plainOrbs()).toBe(0);
  expect(art()).toBeGreaterThan(4);
  await r.fireEvent(squares[7], "click", { pointerId: 1 });
  expect(onPlay).toHaveBeenCalledWith(7);

  await r.update(show("plain"));
  expect([plainOrbs(), art()]).toEqual([1, 0]);
  await r.unmount();
});
