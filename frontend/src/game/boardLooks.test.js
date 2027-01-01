import { LOOKS, loadLook, lookById, nextLook, saveLook } from "./boardLooks";
import { arMetrics, arStand, placeInFront } from "./arLayout";
import { ZOOM_LIMIT, cameraFraming } from "./boardLayout";

beforeEach(() => localStorage.clear());

test("a choice of look is remembered, and nonsense falls back to the plain board", () => {
  expect(loadLook()).toBe("plain");
  saveLook("space");
  expect(loadLook()).toBe("space");
  saveLook("moon cheese");
  expect(loadLook()).toBe("plain");
  expect(lookById(undefined).id).toBe("plain");
});

test("stepping through the looks visits every one and comes back", () => {
  const seen = [];
  for (let id = "plain", i = 0; i < LOOKS.length; i++) { seen.push(id); id = nextLook(id); }
  expect(new Set(seen).size).toBe(LOOKS.length);
  expect(nextLook(seen[seen.length - 1])).toBe("plain");
});

test.each([3, 4])("in AR a %i-level frame stands on the table, clear of the light bar and the panel", (N) => {
  const { scale, width } = arMetrics(N);
  const plain = arStand(N, lookById("plain"));
  Object.entries({ lift: 0.05, bar: width / 2 + 0.075, panel: width / 2 + 0.17, back: 0, drop: 0 })
    .forEach(([name, value]) => expect(plain[name]).toBeCloseTo(value, 9));
  LOOKS.slice(1).forEach((look) => {
    const s = arStand(N, look);
    expect(s.lift - look.foot * scale).toBeGreaterThan(0);
    expect(s.bar - 0.015).toBeGreaterThan(width / 2 + look.reach * scale);
    // However far the frame stands out, the panel starts as far from the player as it always did.
    const near = (stand) => -placeInFront({ x: 0, y: 1.6, z: 0 }, { x: 0, y: 0, z: -1 }, stand).z - stand.panel;
    expect(near(s)).toBeCloseTo(near(plain), 5);
  });
});

test("every look fits the window within the zoom limit, phones included", () => {
  LOOKS.forEach(({ room }) => [3, 4].forEach((N) => {
    expect(cameraFraming(N, 390, 788, { top: 52, bottom: 190 }, room).dist).toBeLessThan(ZOOM_LIMIT);
    expect(cameraFraming(N, 667, 319, { top: 52, bottom: 190 }, room).dist).toBeLessThan(ZOOM_LIMIT);
  }));
});
