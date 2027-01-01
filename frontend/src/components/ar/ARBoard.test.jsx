import ReactThreeTestRenderer from "@react-three/test-renderer";
import { emptyBoard } from "../../game/logic";
import { Tabletop } from "./ARBoard";

// Stands in for a headset session, which only exists on a real device.
const mockEnd = jest.fn();
const mockInputs = { now: [] };
jest.mock("@react-three/xr", () => {
  const state = {
    visibilityState: "visible",
    originReferenceSpace: { addEventListener() {}, removeEventListener() {} },
    detectedPlanes: [],
    get inputSourceStates() { return mockInputs.now; },
    session: { end: () => mockEnd() },
  };
  const store = { getState: () => state, subscribe: () => () => {}, enterAR: async () => {} };
  return {
    createXRStore: () => store,
    useXRStore: () => store,
    useXR: (pick) => pick(state),
    XR: ({ children }) => children,
    IfInSessionMode: ({ children }) => children,
  };
});
jest.mock("../board/Label", () => ({ LabelSprite: () => null, LabelPlate: () => null }));

beforeEach(() => { mockInputs.now = []; });

const byWidth = (r, w) =>
  r.scene.findAll((n) => n.type === "Mesh" && n.instance.geometry?.parameters?.width === w);

test("a pinch in a square plays it at once, and the panel buttons work", async () => {
  const onPlay = jest.fn();
  const panel = {
    status: { text: "Blue's turn", color: "#2B4FFF" }, moves: 0, players: 2, canUndo: false, exploded: true,
    onUndo: jest.fn(), onToggleExplode: jest.fn(), onNewGame: jest.fn(),
  };
  const r = await ReactThreeTestRenderer.create(
    <Tabletop
      panel={panel}
      scene={{ N: 3, board: emptyBoard(3), currentPlayer: 0, onPlay, winningLine: null, disabled: false, exploded: true }}
    />
  );
  const squares = r.scene.findAll((n) => n.instance.name === "reach");
  expect(squares).toHaveLength(27);
  await r.fireEvent(squares[13], "pointerDown", { pointerId: 1 });
  expect(onPlay).toHaveBeenCalledWith(13);

  const [undo] = byWidth(r, 0.17);
  const [spread, newGame, exit] = byWidth(r, 0.084);
  expect(undo.props.onPointerDown).toBeUndefined(); // nothing to undo yet
  await r.fireEvent(spread, "pointerDown");
  await r.fireEvent(newGame, "pointerDown");
  await r.fireEvent(exit, "pointerDown");
  expect(panel.onToggleExplode).toHaveBeenCalledTimes(1);
  expect(panel.onNewGame).toHaveBeenCalledTimes(1);
  expect(mockEnd).toHaveBeenCalledTimes(1);
  expect(byWidth(r, 0.2)).toHaveLength(1); // the bar to move it by

  await r.update(
    <Tabletop
      panel={{ ...panel, canUndo: true }}
      scene={{ N: 3, board: emptyBoard(3), currentPlayer: 0, onPlay, winningLine: null, disabled: false, exploded: true }}
    />
  );
  await r.fireEvent(byWidth(r, 0.17)[0], "pointerDown");
  expect(panel.onUndo).toHaveBeenCalledTimes(1);
  await r.unmount();
});

test("the headset app swaps Exit AR for a menu, whose Quit leaves AR", async () => {
  mockEnd.mockClear();
  const onMenu = jest.fn();
  const press = { four: jest.fn(), quit: jest.fn() };
  const scene = { N: 3, board: emptyBoard(3), currentPlayer: 0, onPlay: () => {}, winningLine: null, disabled: false, exploded: true };
  const panel = {
    status: { text: "Your turn", color: "#2B4FFF" }, moves: 0, players: 2, canUndo: false, exploded: true,
    onUndo() {}, onToggleExplode() {}, onNewGame() {}, onMenu,
  };
  const r = await ReactThreeTestRenderer.create(<Tabletop panel={panel} scene={scene} />);
  await r.fireEvent(byWidth(r, 0.084)[2], "pointerDown");
  expect(onMenu).toHaveBeenCalledTimes(1);
  expect(mockEnd).not.toHaveBeenCalled();

  const menu = { title: "Set up a match", rows: [[{ label: "4 levels", onPress: press.four }], [{ label: "Quit", quits: true, onPress: press.quit }]] };
  await r.update(<Tabletop panel={{ ...panel, menu }} scene={scene} />);
  const [four, quit] = byWidth(r, 0.084);
  await r.fireEvent(four, "pointerDown");
  expect(press.four).toHaveBeenCalledTimes(1);
  expect(mockEnd).not.toHaveBeenCalled();
  await r.fireEvent(quit, "pointerDown");
  expect(mockEnd).toHaveBeenCalledTimes(1);
  expect(press.quit).toHaveBeenCalledTimes(1);
  await r.unmount();
});

test("controllers get size buttons, a turning stick and an undo button, and hands do not", async () => {
  const gamepad = { axes: [0, 0, 0, 0], buttons: Array.from({ length: 6 }, () => ({ pressed: false })) };
  const scene = { N: 3, board: emptyBoard(3), currentPlayer: 0, onPlay: () => {}, winningLine: null, disabled: false, exploded: true };
  const panel = {
    status: { text: "Your turn", color: "#2B4FFF" }, moves: 2, players: 2, canUndo: true, exploded: true,
    onUndo: jest.fn(), onToggleExplode() {}, onNewGame() {},
  };
  const r = await ReactThreeTestRenderer.create(<Tabletop panel={panel} scene={scene} />);
  expect(byWidth(r, 0.084)).toHaveLength(3);

  mockInputs.now = [{ type: "controller", inputSource: { gamepad } }];
  await r.update(<Tabletop panel={{ ...panel }} scene={scene} />);
  const small = byWidth(r, 0.084);
  expect(small).toHaveLength(5);
  const rig = r.scene.children[0].instance;
  for (let i = 0; i < 9; i++) await r.fireEvent(small[4], "pointerDown");
  expect(rig.scale.x).toBe(2); // the upper limit
  for (let i = 0; i < 9; i++) await r.fireEvent(small[3], "pointerDown");
  expect(rig.scale.x).toBe(0.6);

  gamepad.axes[2] = 1;
  await r.advanceFrames(10, 0.05);
  expect(rig.rotation.y).toBeGreaterThan(0.5);
  gamepad.axes[2] = 0;

  gamepad.buttons[4].pressed = true;
  await r.advanceFrames(5, 0.05);
  expect(panel.onUndo).toHaveBeenCalledTimes(1); // once per press, however long it is held
  await r.unmount();
});

test("the panel steps through the board looks, with hands and with controllers", async () => {
  const scene = { N: 3, board: emptyBoard(3), currentPlayer: 0, onPlay: () => {}, winningLine: null, disabled: false, exploded: true, look: "plain" };
  const panel = {
    status: { text: "Your turn", color: "#2B4FFF" }, moves: 2, players: 2, canUndo: true, exploded: true,
    onUndo() {}, onToggleExplode() {}, onNewGame() {}, onLook: jest.fn(),
  };
  const r = await ReactThreeTestRenderer.create(<Tabletop panel={panel} scene={scene} />);
  await r.fireEvent(byWidth(r, 0.268)[0], "pointerDown");
  expect(panel.onLook).toHaveBeenCalledTimes(1);
  mockInputs.now = [{ type: "controller", inputSource: { gamepad: null } }];
  await r.update(<Tabletop panel={{ ...panel }} scene={scene} />);
  expect(byWidth(r, 0.084)).toHaveLength(6);
  await r.fireEvent(byWidth(r, 0.084)[5], "pointerDown");
  expect(panel.onLook).toHaveBeenCalledTimes(2);
  await r.unmount();
});
