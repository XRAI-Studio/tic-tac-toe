import { starTriangles } from "./starShape";

const points = (flat) => Array.from({ length: flat.length / 3 }, (_, i) => flat.slice(i * 3, i * 3 + 3));
const key = (p) => p.map((n) => n.toFixed(4)).join();

test("the star is closed: every edge joins exactly two triangles, facing the same way round", () => {
  const p = points(starTriangles());
  expect(p).toHaveLength((8 * 6 + 6 * 4) * 3);
  const edges = new Map();
  for (let i = 0; i < p.length; i += 3) {
    [[0, 1], [1, 2], [2, 0]].forEach(([a, b]) => {
      const e = `${key(p[i + a])}>${key(p[i + b])}`;
      expect(edges.has(e)).toBe(false);
      edges.set(e, true);
    });
  }
  for (const e of edges.keys()) expect(edges.has(e.split(">").reverse().join(">"))).toBe(true);
});

test("every face looks outwards, and the star stands on its square", () => {
  const p = points(starTriangles());
  for (let i = 0; i < p.length; i += 3) {
    const [a, b, c] = [p[i], p[i + 1], p[i + 2]];
    const u = b.map((n, k) => n - a[k]);
    const v = c.map((n, k) => n - a[k]);
    const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    expect(normal.reduce((sum, n, k) => sum + n * a[k], 0)).toBeGreaterThan(0);
  }
  expect(Math.min(...p.map(([, y]) => y))).toBeCloseTo(-1);
});
