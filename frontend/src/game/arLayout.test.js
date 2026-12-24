import { arMetrics, insideOutline, placeInFront, surfaceUnder } from "./arLayout";

const table = { y: 0.74, outline: [{ x: -0.5, z: -1 }, { x: 0.5, z: -1 }, { x: 0.5, z: -0.2 }, { x: -0.5, z: -0.2 }] };

test.each([3, 4])("a %i-level board is table sized with room for a hand", (N) => {
  const m = arMetrics(N);
  expect(m.square).toBeGreaterThan(0.08);
  expect(m.levelGap).toBeGreaterThan(0.14);
  expect(m.width).toBeLessThan(0.4);
  expect(m.height).toBeLessThan(0.5);
});

test("starts in front of the player and faces them", () => {
  const ahead = placeInFront({ x: 0, y: 1.6, z: 0 }, { x: 0, y: -0.3, z: -1 });
  expect(ahead.x).toBeCloseTo(0);
  expect(ahead.z).toBeCloseTo(-0.55);
  expect(ahead.y).toBeCloseTo(1.05);
  expect(Math.abs(ahead.turn)).toBeCloseTo(0);

  // Facing +x: the board's front (+z before turning) must point back along -x.
  const right = placeInFront({ x: 0, y: 1.2, z: 0 }, { x: 1, y: 0, z: 0 });
  expect(right.x).toBeCloseTo(0.55);
  expect(Math.sin(right.turn)).toBeCloseTo(-1);
});

test("copes with looking straight down and with a low seat", () => {
  const down = placeInFront({ x: 0, y: 0.7, z: 0 }, { x: 0, y: -1, z: 0 });
  expect(down.z).toBeCloseTo(-0.55);
  expect(down.y).toBeCloseTo(0.35);
});

test("settles on a real table only when over it and close to it", () => {
  expect(insideOutline(0, -0.5, table.outline)).toBe(true);
  expect(surfaceUnder({ x: 0, y: 0.85, z: -0.5 }, [table])).toBe(0.74);
  expect(surfaceUnder({ x: 0, y: 1.2, z: -0.5 }, [table])).toBeNull();
  expect(surfaceUnder({ x: 0.9, y: 0.8, z: -0.5 }, [table])).toBeNull();
  expect(surfaceUnder({ x: 0, y: 0.8, z: -0.5 }, [])).toBeNull();
  expect(surfaceUnder({ x: 0, y: 0.8, z: -0.5 }, [{ ...table, y: 0.65 }, table])).toBe(0.74);
});
