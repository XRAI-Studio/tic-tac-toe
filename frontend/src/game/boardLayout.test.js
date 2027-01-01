import { cellNotation, idx } from "./logic";
import {
  LEVEL_TINTS, boardSpec, cameraFraming, cellName, guideFor, levelY, tileCenter, traySize,
} from "./boardLayout";

describe.each([3, 4])("a %i-level board", (N) => {
  test("levels stack upwards and never touch", () => {
    for (const spread of [0, 0.5, 1]) {
      for (let l = 1; l < N; l++) {
        const gap = levelY(N, l, spread) - levelY(N, l - 1, spread);
        // In a headset the space to pinch in is half a step tall, so it must fit in the gap.
        expect(gap).toBeGreaterThan(boardSpec(N).step * 0.5);
      }
    }
  });

  test("is centred, or stands on its bottom level when asked to", () => {
    expect(levelY(N, 0, 1) + levelY(N, N - 1, 1)).toBeCloseTo(0);
    expect(levelY(N, 0, 1, "bottom")).toBe(0);
  });

  test("tiles stay inside the tray", () => {
    const { tile } = boardSpec(N);
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const { x, z } = tileCenter(N, r, c);
      expect(Math.abs(x) + tile / 2).toBeLessThanOrEqual(traySize(N) / 2);
      expect(Math.abs(z) + tile / 2).toBeLessThanOrEqual(traySize(N) / 2);
    }
  });

  test("the spoken name matches the move log", () => {
    const flat = idx(N, 1, 0, 2);
    expect(cellName(N, flat)).toBe("Level 2 · Row 1 · Col 3");
    expect(cellNotation(N, flat).label).toBe("L2·R1·C3");
  });

  test("the guide marks one stack and one cross", () => {
    const target = idx(N, 1, 1, 1);
    const kinds = Array.from({ length: N ** 3 }, (_, f) => guideFor(N, f, target));
    expect(kinds.filter((k) => k === "target")).toHaveLength(1);
    expect(kinds.filter((k) => k === "stack")).toHaveLength(N - 1);
    expect(kinds.filter((k) => k === "cross")).toHaveLength(2 * (N - 1));
    expect(guideFor(N, 0, null)).toBeNull();
    expect(guideFor(N, 0, 0)).toBe("target");
  });

  test("narrow windows push the camera back", () => {
    const wide = cameraFraming(N, 1440, 800);
    const phone = cameraFraming(N, 390, 788, { top: 52, bottom: 190 });
    expect(phone.dist).toBeGreaterThan(wide.dist);
    expect(phone.dist).toBeLessThan(45); // the zoom limit set in Board3D
    expect(cameraFraming(N, 667, 319, { top: 52, bottom: 190 }).dist).toBeLessThan(45);
    expect(wide.shift).toBe(0);
    expect(phone.shift).toBe(69);
  });

  test("has a tint for every level in both themes", () => {
    for (const tints of Object.values(LEVEL_TINTS)) {
      expect(new Set(tints.slice(0, N)).size).toBe(N);
    }
  });
});
