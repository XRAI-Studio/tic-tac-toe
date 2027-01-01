// The spiky star piece, worked out as plain numbers (no three.js) so it can be tested.
//
// Fourteen spikes: eight long ones towards the corners of a cube and six shorter ones along
// its axes. From straight above and from straight in front the long spikes make an X, so the
// piece still reads as the X it replaces, and it stands on its lower spikes.
// The valleys between spikes sit on the corners of a truncated octahedron, whose eight
// six-sided faces and six four-sided faces each carry one spike.

const CORNER_REACH = 1.7; // length of a long spike; 1.7 / √3 ≈ 0.98 of it points down
const AXIS_REACH = 1;
const VALLEY = 0.5;

const signs = [1, -1];
const CORNERS = signs.flatMap((x) => signs.flatMap((y) => signs.map((z) => [x, y, z])));
const AXES = signs.flatMap((s) => [[s, 0, 0], [0, s, 0], [0, 0, s]]);
const VALLEYS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].flatMap((p) =>
  signs.flatMap((a) => signs.map((b) => {
    let used = 0;
    return p.map((v) => (v === 0 ? 0 : v * (used++ === 0 ? a : b)));
  }))
);

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const scaleTo = (v, length) => v.map((n) => (n * length) / Math.hypot(...v));

/** The valley points around one spike, in order, anticlockwise when seen from outside. */
function ringAround(tip) {
  const near = Math.max(...VALLEYS.map((v) => dot(v, tip)));
  const ring = VALLEYS.filter((v) => dot(v, tip) === near);
  const out = scaleTo(tip, 1);
  const right = scaleTo(ring[0].map((n, i) => n - out[i] * dot(ring[0], out)), 1);
  const up = cross(out, right);
  const angle = (v) => Math.atan2(dot(v, up), dot(v, right));
  return ring.sort((a, b) => angle(a) - angle(b));
}

/** Corner positions of every triangle, nine numbers each, for a star of "radius" 1. */
export function starTriangles() {
  const out = [];
  const addSpikes = (tips, reach) => tips.forEach((tip) => {
    const ring = ringAround(tip);
    ring.forEach((v, i) => {
      out.push(...scaleTo(tip, reach), ...scaleTo(v, VALLEY), ...scaleTo(ring[(i + 1) % ring.length], VALLEY));
    });
  });
  addSpikes(CORNERS, CORNER_REACH);
  addSpikes(AXES, AXIS_REACH);
  return out;
}
